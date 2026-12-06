// DEGEN DRIFT: the caldera's materials (ruling 61, the scenery uplift; Evrtek: "The scenery needs more realism. Not
// just in the design and look but in the variety that a true world would have in it"). A volcanic island is not one
// black: it is old weathered basalt gone grey-brown with lichen, young a'a (a field of sharp black clinker), young
// pahoehoe (smooth, ropy, with a glassy skin that catches the fire), red and black cinders on the cones, grey ash where
// the forest burnt, black sand on the beaches, sulphur crusts round the vents, cliffs of stacked flows with a red baked
// layer between each, and the lava itself. Which of them lies where is the plan's (calderaland.js): the ZONE MAP, one
// small picture over the whole land (red: lava, green: young flow, its shade the kind, blue: sulphur), plus three
// shares per vertex (cinders, ash, the cones' red). The same map, read blurred, is the lava's light on everything near it.
//   terrainMaterial  the land
//   rockMaterial     every built rock (calderarock.js, the road cuts): basalt, columns, obsidian, spatter
//   lavaMaterial     the lakes and rivers of it: plates of crust drifting over the glow, the seams between them bright
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import { SAFE } from '../glsafe.js?v=1.2.8';
import { FILTER_GLSL } from './city.js?v=1.2.8';
import { photoSet } from './phototex.js?v=1.2.8';
import { MIST, rng } from './alpineart.js?v=1.2.8';

const g3 = (c) => `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`;
const C = (h) => new THREE.Color(h);
const f = (n, d = 4) => Number(n).toFixed(d);
const fogU = () => THREE.UniformsUtils.clone(THREE.UniformsLib.fog);
export { rng, g3, f, fogU, C };

// the island's own colours under an even light (the world's baked night multiplies them)
export const COL = {
  old: C('#463e3c'), old2: C('#3a3436'), lichen: C('#6a6a5c'), rust: C('#5a3022'),
  aa: C('#2a2426'), pah: C('#3a3a44'), cinB: C('#2e2628'), cinR: C('#7a3826'), ash: C('#6e6864'),
  sand: C('#242024'), sul: C('#d0b03a'), alt: C('#9a8c74'), bas: C('#3a3436'), clink: C('#4a3028'), bole: C('#7a3018'),
  gravel: C('#4a4446'), obs: C('#0c0a10'), moss: C('#3e4632'),
};
// the light of lava on what is near it
export const LAVA_L = C('#ff5a18');

// ---------------------------------------------------------------- the land
// attributes: color (the baked light alone: the region paints the land white), normal, aC (distance from the road's
// wall, cinders 0..1, ash 0..1, the cones' red 0..1). Z: the zone map { tex, x0, z0, ext }; A: the low haze (MIST)
export function terrainMaterial(ctx, Z, A, { hi = true, sea = -6 } = {}) {
  const sun = ctx.sun, sh = new THREE.Vector2(sun.x, sun.z).normalize(), sz = { tier: ctx.tier };
  // medium asks for ONE photograph (the aerial rubble, the a'a and the old ground's detail); high adds the gravel (the
  // cinders) and the cliff (the steep)
  const PA = photoSet('aerial_rocks_02', sz), PG = hi ? photoSet('gravel_floor_02', sz) : PA, PC = hi ? photoSet('cliff_side', sz) : PA;
  const uPA = { value: new THREE.Vector3() }; ctx.onFrame.push(() => uPA.value.set(PA.on.value, hi ? PG.on.value : 0, hi ? PC.on.value : 0));
  const rim = ctx.PAL.horizonSun.clone().multiplyScalar(0.5), sky = ctx.PAL.horizonSun.clone().lerp(ctx.PAL.sky, 0.5).multiplyScalar(0.6), fire = ctx.PAL.horizonSun.clone().multiplyScalar(0.42);
  return new THREE.ShaderMaterial({
    uniforms: Object.assign(fogU(), { grain: { value: ctx.grain }, time: ctx.uTime, tZone: { value: Z.tex }, uZ: { value: new THREE.Vector3(Z.x0, Z.z0, 1 / Z.ext) },
      tA: { value: PA.diff }, tAN: { value: PA.nor }, tG: { value: PG.diff }, tC: { value: PC.diff }, tCN: { value: PC.nor }, uMA: PA.mean, uMG: PG.mean, uMC: PC.mean, uPA, uLand: (ctx.cal && ctx.cal.uLand) || { value: 0 } }), fog: true,
    vertexShader: `attribute vec3 color; attribute vec4 aC; varying vec3 vLight; varying vec3 vN; varying vec3 vW; varying vec4 vC;
      #include <fog_pars_vertex>
      void main() { vLight = color; vN = normal; vC = aC; vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D grain; uniform sampler2D tZone; uniform vec3 uZ; uniform sampler2D tA; uniform sampler2D tAN; uniform sampler2D tG; uniform sampler2D tC; uniform sampler2D tCN;
      uniform vec3 uMA; uniform vec3 uMG; uniform vec3 uMC; uniform vec3 uPA; uniform float time; uniform float uLand;
      varying vec3 vLight; varying vec3 vN; varying vec3 vW; varying vec4 vC;${SAFE}${FILTER_GLSL}
      #include <fog_pars_fragment>
      ${MIST(A, hi)}
      const vec2 LH = vec2(${f(sh.x)}, ${f(sh.y)});
      void main() {
        vec3 N = normalize(vN); vec2 p = vW.xz; float dist = length(vW - cameraPosition); vec3 V = (cameraPosition - vW) / max(dist, 1e-3);
        vec2 zu = (p - uZ.xy) * uZ.z; vec3 zn = texture2D(tZone, zu).rgb, zh = texture2D(tZone, zu, 4.5).rgb;
        float n0 = texture2D(grain, p * 0.0021).g, n1 = texture2D(grain, p * 0.0113).g, n2 = texture2D(grain, p * 0.061 + 0.37).g; vec4 fg = texture2D(grain, p * 0.47);
        float nearK = 1.0 - smoothstep(70.0, 240.0, dist); fg = mix(vec4(0.5), fg, nearK);
        float slope = 1.0 - N.y + (n2 - 0.5) * 0.07, edge = vC.x, cin = vC.y, ash = vC.z, red = vC.w;
        float flow = smoothstep(0.16, 0.42, zn.g), pah = flow * (1.0 - smoothstep(0.66, 0.88, zn.g)), lava = smoothstep(0.1, 0.55, zn.r), sul = smoothstep(0.08, 0.55, zn.b);
        vec2 tg = normalize(vec2(-N.z, N.x) + vec2(1e-4, 0.0)); float hx = dot(p, tg);
        // the old land: weathered basalt, grey-brown, patches of lichen and of iron's rust
        vec3 old = mix(${g3(COL.old)}, ${g3(COL.old2)}, smoothstep(0.35, 0.7, n1)) * (0.7 + 0.8 * fg.r);
        old = mix(old, ${g3(COL.lichen)} * (0.7 + 0.5 * fg.g), smoothstep(0.6, 0.8, n2 + n1 * 0.3) * 0.4);
        old = mix(old, ${g3(COL.rust)}, smoothstep(0.62, 0.8, n0 + (n2 - 0.5) * 0.4) * 0.35);
        // what grows on the oldest flows (a kipuka's grass and moss), in drifts where it is level enough to hold soil
        old = mix(old, ${g3(COL.moss)} * (0.6 + 0.8 * fg.g), smoothstep(0.5, 0.7, n1 * 0.6 + n0 * 0.4 + (fg.g - 0.5) * 0.25) * (1.0 - smoothstep(0.16, 0.36, slope)) * 0.6);
        // (round 2) the land mottled at a size a driver reads: drifts of grey ash (a sheen on them, below), fields of
        // red-black cinder, slabs of bare black basalt, metres to tens of metres across, their edges sharp
        float mA = texture2D(grain, p * 0.0149 + vec2(0.41, 0.13) + (n2 - 0.5) * 0.06).g, mB = texture2D(grain, p * 0.0061 + vec2(0.77, 0.29)).g;
        float drift = smoothstep(0.53, 0.58, mA * 0.6 + mB * 0.4 + (n2 - 0.5) * 0.18 + (fg.g - 0.5) * 0.05);
        float field = smoothstep(0.55, 0.6, (1.0 - mA) * 0.45 + mB * 0.3 + n1 * 0.25 + (n2 - 0.5) * 0.16) * (1.0 - drift);
        float slab = smoothstep(0.58, 0.63, (1.0 - mB) * 0.55 + (1.0 - n1) * 0.45 + (n2 - 0.5) * 0.1) * (1.0 - drift) * (1.0 - field);
        old = mix(old, mix(${g3(COL.cinB)}, ${g3(COL.cinR)}, smoothstep(0.4, 0.7, n2 + mA * 0.3)) * (0.55 + 0.9 * fg.g), field * 0.85);
        old = mix(old, ${g3(COL.bas)} * 0.7 * (0.8 + 0.4 * fg.r), slab * 0.8);
        old = mix(old, ${g3(COL.ash)} * (0.85 + 0.25 * n2) * (0.9 + 0.2 * fg.r), drift * 0.9);
        float pr = 1.0;
        if (uPA.x > 0.5) { vec2 aq = p * 0.19; vec3 ad = clamp(texture2D(tA, aq).rgb / uMA, 0.0, 2.4); old *= mix(vec3(1.0), ad, 0.75);${hi ? ' vec3 an = texture2D(tAN, aq).rgb; pr = clamp(1.0 + ((an.x - 0.5) * LH.x + (an.y - 0.5) * LH.y) * 2.6, 0.35, 1.8);' : ''} }
        // young flows: a'a, a field of black clinker (the photograph's rubble, harder); pahoehoe, smooth, in toes and
        // ropes, its glassy skin catching the fire
        vec3 aa = ${g3(COL.aa)} * (0.4 + 1.1 * fg.r * fg.g + 0.25 * n2) * mix(vec3(1.0), old / max(${g3(COL.old)}, vec3(0.01)), 0.35);
        float ra = (p.x * 0.83 + p.y * 0.55) * 2.6 + (n1 - 0.5) * 30.0 + (n2 - 0.5) * 6.0, rw = fwidth(ra) + 1e-3;
        float rope = (0.5 + 0.5 * sin(ra)) * clamp(1.6 - rw * 0.9, 0.0, 1.0), toe = ddPulse(n2 * 3.0, 0.0, 0.08, fwidth(n2 * 3.0) + 1e-3) * nearK;
        vec3 ph = ${g3(COL.pah)} * (0.7 + 0.45 * n1) * (0.82 + 0.3 * rope) * (1.0 - 0.55 * toe);
        vec3 yf = mix(aa, ph, pah / max(flow, 1e-3));
        // cinders: black lower down, oxidised red toward the cones' mouths; ash grey where the forest burnt
        vec3 cn = mix(${g3(COL.cinB)}, ${g3(COL.cinR)}, red * smoothstep(0.3, 0.6, n1 + 0.15)) * (0.55 + 0.9 * fg.g);
${hi ? `        if (uPA.y > 0.5) cn *= mix(vec3(1.0), clamp(texture2D(tG, p * 0.23).rgb / uMG, 0.0, 2.2), 0.7);` : ''}
        vec3 ashc = ${g3(COL.ash)} * (0.72 + 0.4 * n2) * (0.85 + 0.3 * fg.r);
        // sulphur: yellow crusts on pale altered ground, an orange of iron round them
        vec3 sc = mix(${g3(COL.alt)} * (0.7 + 0.5 * fg.r), ${g3(COL.sul)} * (0.75 + 0.5 * fg.g), smoothstep(0.4, 0.7, zn.b + (fg.g - 0.5) * 0.5));
        sc = mix(sc, ${g3(COL.rust)} * 1.6, smoothstep(0.08, 0.2, zn.b) * (1.0 - smoothstep(0.2, 0.4, zn.b)) * 0.6);
        // black sand: low by the water, wet and dark at the waterline
        float beach = (1.0 - smoothstep(${f(sea + 2.4, 2)}, ${f(sea + 4.6, 2)} + n1 * 2.0, vW.y)) * (1.0 - smoothstep(0.22, 0.45, slope)), wet = 1.0 - smoothstep(${f(sea + 0.1, 2)}, ${f(sea + 1.1, 2)}, vW.y);
        vec3 sand = ${g3(COL.sand)} * (0.8 + 0.4 * fg.r) * (1.0 - 0.45 * wet);
        // the steep: stacked flows, each a massive bed with its rubbly top, a red baked layer between, columns in the beds
        float sy = vW.y + (n0 - 0.5) * 7.0 + hx * 0.015, sw = fwidth(sy / 4.6) + 1e-3;
        float bole = ddPulse(sy / 4.6, 0.0, 0.07, sw), clink = ddPulse(sy / 4.6, 0.07, 0.3, sw);
        vec3 cliff = mix(${g3(COL.bas)} * (0.6 + 0.8 * fg.r), ${g3(COL.clink)} * (0.5 + 0.9 * fg.g), clink);
        cliff = mix(cliff, ${g3(COL.bole)}, bole * 0.85);
        cliff *= 1.0 - 0.38 * ddPulse(hx / 1.3 + n1 * 0.7, 0.0, 0.09, fwidth(hx / 1.3) + 1e-3) * (1.0 - clink) * clamp(0.5 - fwidth(hx / 1.3) * 2.0 + 0.5, 0.0, 1.0);
        float relief = 1.0;
${hi ? `        if (uPA.z > 0.5) { vec2 cq = vec2(hx, vW.y) * 0.1; cliff *= mix(vec3(1.0), clamp(texture2D(tC, cq).rgb / uMC, 0.0, 2.2), 0.7); vec3 cnn = texture2D(tCN, cq).rgb; relief = clamp(1.0 + ((cnn.x - 0.5) * dot(tg, LH) + (cnn.y - 0.5) * 0.6) * 2.2, 0.4, 1.7); }` : ''}
        vec3 alb = old * pr;
        alb = mix(alb, cn, cin);
        alb = mix(alb, ashc, ash * (1.0 - cin * 0.6));
        alb = mix(alb, yf, flow);
        alb = mix(alb, sc, sul);
        alb = mix(alb, sand, beach * (1.0 - flow));
        float rockK = smoothstep(0.3, 0.52, slope) * (1.0 - 0.6 * cin) * (1.0 - flow * 0.5);
        alb = mix(alb, cliff * relief, rockK);
        // the shoulder: graded grey gravel out to a few metres from the wall
        alb = mix(alb, ${g3(COL.gravel)} * (0.5 + 0.9 * fg.r), (1.0 - smoothstep(1.2, 4.0 + 2.0 * n2, edge)) * 0.85);
        // relief: the land's small shapes lit from the fire's side
${hi ? `        float b2 = texture2D(grain, (p + LH * 1.5) * 0.061 + 0.37).g, bf = texture2D(grain, (p + LH * 0.22) * 0.47).g;
        float rl = 1.0 + (n2 - b2) * 2.2 * (0.35 + 0.65 * nearK) + (fg.g - mix(0.5, bf, nearK)) * 1.4 * (1.0 - pah * 0.6);` : `        float rl = 0.86 + 0.3 * n2;`}
        vec3 col = alb * vLight * clamp(rl, 0.35, 1.9);
        // the lava's light on everything near it (the zone map read blurred), the fire's sheen on glassy pahoehoe and wet sand
        col += alb * ${g3(LAVA_L)} * min(zh.r, 0.5) * 16.0 + ${g3(LAVA_L)} * zh.r * zh.r * 0.05;
        // (round 2) the glow close round a crack or a channel (the zone map read less blurred, capped: the cracks are
        // painted under the lava's own level); the fire's warmth on whatever faces the cone; the sheen on the ash
        col += alb * ${g3(LAVA_L)} * min(texture2D(tZone, zu, 1.2).r, 0.1) * 11.0;
        vec3 F3 = normalize(vec3(LH.x, 0.32, LH.y));
        col += alb * ${g3(fire)} * max(dot(N, F3), 0.0) * 0.8;
        col += ${g3(sky)} * pow(max(dot(reflect(-V, N), F3), 0.0), 6.0) * drift * (1.0 - flow) * (1.0 - rockK) * 0.18 * min(1.0, dot(vLight, vec3(0.6)) + 0.4);
        // the plume's lightning, as one soft swell of cold light over the land (calderaair.js lightning: uLand)
        col += alb * vec3(0.5, 0.56, 0.85) * uLand * (0.15 + max(dot(N, normalize(vec3(LH.x, 0.9, LH.y))), 0.0)) * 0.5;
        float sheen = pow(max(dot(reflect(-V, normalize(N + vec3(LH.x, 0.0, LH.y) * (rope - 0.5) * 0.25)), normalize(vec3(LH.x, 0.35, LH.y))), 0.0), 12.0);
        col += ${g3(sky)} * sheen * (pah * 0.55 * (0.5 + rope) + wet * beach * 0.7) * min(1.0, dot(vLight, vec3(0.6)) + 0.4);
        // the fire along the edges of the steep that faces it
        col += ${g3(rim)} * pow(1.0 - max(dot(N, V), 0.0), 3.0) * max(dot(normalize(N.xz + vec2(1e-4)), LH), 0.0) * rockK * min(1.0, dot(vLight, vec3(0.6))) * alb * 2.0;
        // the lava itself: plates of crust drifting over the glow
        { float la = texture2D(grain, p * 0.043 + vec2(time * 0.0061, time * 0.0023)).g${hi ? ', lb = texture2D(grain, p * 0.117 - vec2(time * 0.0083, -time * 0.004) + la * 0.08).g' : ', lb = n2'};
          float crust = smoothstep(0.44, 0.64, la * 0.62 + lb * 0.38) * (1.0 - smoothstep(0.55, 0.95, zn.r)) , seam = 1.0 - smoothstep(0.0, 0.07 + fwidth(la) * 2.0, abs(la * 0.62 + lb * 0.38 - 0.5));
          float pulse = 0.9 + 0.1 * sin(time * 0.8 + la * 24.0);
          vec3 hot = mix(vec3(1.4, 0.16, 0.012), vec3(1.6, 0.6, 0.12), smoothstep(0.6, 1.0, zn.r)) * (0.75 + 0.5 * lb) * pulse;
          vec3 lc = mix(hot, vec3(0.028, 0.012, 0.01) * (0.5 + n2), crust) + vec3(1.2, 0.36, 0.06) * seam * crust * 0.8 * pulse;
          col = mix(col, lc, lava); }
        col = mix(col, ALP_MIST, alpMist(vW, dist));
        gl_FragColor = vec4(ddSafe(col), 1.0);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

// ---------------------------------------------------------------- rock
// Every built rock (alpinerock.js Faces and boulders; calderarock.js). Vertex colour (or the instance's): the baked
// light, per face. aRock: x the kind, y the rock's own number. Kinds: 0 basalt, 1 a road cut (columns in it, the
// red layer between flows), 3 obsidian (glass: black, banded, its fractures catching the fire), 4 spatter and scoria
// (red-black, frothy), 5 a column's faces (cross-joints, a paler weathered top). The zone map's halo lights any of it
// that stands near lava.
export function rockMaterial(ctx, Z, A, { hi = true, photo = 'rock_face_03' } = {}) {
  const PS = photoSet(photo, { tier: ctx.tier }), sunH = new THREE.Vector2(ctx.sun.x, ctx.sun.z).normalize(), rim = ctx.PAL.horizonSun.clone().multiplyScalar(0.5);
  const fv = new THREE.Vector3(ctx.sun.x, 0.3, ctx.sun.z).normalize(), fire = { r: fv.x, g: fv.y, b: fv.z }, sky =ctx.PAL.horizonSun.clone().lerp(ctx.PAL.sky, 0.4);
  return new THREE.ShaderMaterial({
    uniforms: Object.assign(fogU(), { grain: { value: ctx.grain }, time: ctx.uTime, tZone: { value: Z.tex }, uZ: { value: new THREE.Vector3(Z.x0, Z.z0, 1 / Z.ext) }, tP: { value: PS.diff }, tPN: { value: PS.nor }, uPhoto: PS.on, uMP: PS.mean, uLand: (ctx.cal && ctx.cal.uLand) || { value: 0 } }), fog: true,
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
    fragmentShader: `uniform sampler2D grain; uniform sampler2D tZone; uniform vec3 uZ; uniform sampler2D tP; uniform sampler2D tPN; uniform float uPhoto; uniform vec3 uMP; uniform float time; uniform float uLand;
      varying vec3 vC; varying vec3 vW; varying vec3 vN; varying vec2 vUv; varying vec2 vR;${SAFE}${FILTER_GLSL}
      #include <fog_pars_fragment>
      ${MIST(A, hi)}
      void main() {
        vec3 N = normalize(vN); vec2 tg = normalize(vec2(-N.z, N.x) + vec2(1e-4, 0.0)); float dist = length(vW - cameraPosition); vec3 V = (cameraPosition - vW) / max(dist, 1e-3);
        float hx = dot(vW.xz, tg) + vR.y * 3.0; vec2 q = vec2(hx, vW.y);
        float n0 = texture2D(grain, vW.xz * 0.0021).g, n1 = texture2D(grain, q * 0.031).g; vec4 fg = texture2D(grain, q * 0.83);
        float kind = vR.x, obs = step(2.5, kind) * step(kind, 3.5) + step(5.5, kind), spat = step(3.5, kind) * step(kind, 4.5), colm = step(4.5, kind), cut = step(0.5, kind) * step(kind, 1.5);
        vec3 rock = mix(${g3(COL.bas)}, ${g3(COL.old)}, smoothstep(0.3, 0.7, n1)) * (0.6 + 0.8 * fg.r);
        if (uPhoto > 0.5) { // the photographed stone as detail on the rock's own colour, from the three sides, its relief lit from the fire's side
          vec3 w3 = pow(abs(N), vec3(4.0)); w3 /= w3.x + w3.y + w3.z; vec2 ux = vW.zy * 0.2 + vR.y, uy = vW.xz * 0.2, uz = vW.xy * 0.2 + vR.y;
          vec3 pd = ${hi ? 'texture2D(tP, ux).rgb * w3.x + texture2D(tP, uy).rgb * w3.y + texture2D(tP, uz).rgb * w3.z' : 'texture2D(tP, w3.y > 0.5 ? uy : (w3.x > w3.z ? ux : uz)).rgb'};
${hi ? `          vec3 pn = texture2D(tPN, ux).rgb * w3.x + texture2D(tPN, uy).rgb * w3.y + texture2D(tPN, uz).rgb * w3.z;
          rock *= clamp(1.0 + ((pn.x - 0.5) * dot(tg, vec2(${f(sunH.x)}, ${f(sunH.y)})) + (pn.y - 0.5) * 0.7) * 2.0, 0.4, 1.7);
` : ''}          rock *= mix(vec3(1.0), clamp(pd / uMP, 0.0, 2.2), 0.75 * (1.0 - obs));
        }
        // a road cut and the columns: the stacked flows (the red layer between them) and the columns' joints
        float sy = vW.y + (n0 - 0.5) * 7.0, sw = fwidth(sy / 4.6) + 1e-3, bole = ddPulse(sy / 4.6, 0.0, 0.07, sw) * cut, clink = ddPulse(sy / 4.6, 0.07, 0.28, sw) * cut;
        rock = mix(rock, ${g3(COL.clink)} * (0.5 + 0.9 * fg.g), clink); rock = mix(rock, ${g3(COL.bole)}, bole * 0.85);
        { float cw = fwidth(hx / 1.15) + 1e-3; rock *= 1.0 - 0.42 * ddPulse(hx / 1.15 + n1 * 0.4, 0.0, 0.1, cw) * cut * (1.0 - clink) * step(N.y, 0.6) * clamp(1.0 - cw * 2.0, 0.0, 1.0); }
        // spatter and scoria: frothy, red-black, the red where it was hottest
        rock = mix(rock, mix(${g3(COL.cinB)}, ${g3(COL.cinR)} * 1.2, smoothstep(0.4, 0.75, fg.g + n1 * 0.3)) * (0.5 + 1.0 * fg.r), spat);
        // obsidian: black glass in grey bands
        vec3 glass = ${g3(COL.obs)} * (1.0 + 2.2 * smoothstep(0.55, 0.62, fract(vW.y * 0.9 + n1 * 3.0 + hx * 0.05)) * clamp(1.0 - fwidth(vW.y * 0.9) * 3.0, 0.0, 1.0));
        rock = mix(rock, glass, obs);
        // a column (basalt, or glass): cross-joints every half metre or so, the top paler and rounded by weather
        { float yj = vW.y / 0.62 + vR.y * 0.37, jw = fwidth(yj) + 1e-3; rock *= 1.0 - 0.36 * ddPulse(yj, 0.0, 0.07, jw) * colm * step(N.y, 0.5) * clamp(1.0 - jw, 0.0, 1.0);
          rock = mix(rock, mix(${g3(COL.old)} * 1.25 * (0.7 + 0.6 * fg.g), ${g3(COL.obs)} * 3.0 * (0.55 + 0.9 * fg.r), obs), colm * smoothstep(0.7, 0.95, N.y)); }
        // what faces up: grit and cinders on the ledges
        rock = mix(rock, ${g3(COL.cinB)} * (0.55 + 0.8 * fg.r), smoothstep(0.6, 0.9, N.y + (fg.g - 0.5) * 0.3) * 0.7 * (1.0 - colm) * (1.0 - obs));
        vec3 col = rock * vC;
        // glass and the fresh faces of columns take the fire as a sheen; obsidian's fractures glint. A column's top has
        // weathered dull (glass goes grey and matt where the rain sits): only its broken sides keep the shine
        float sp = pow(max(dot(reflect(-V, N), ${g3(fire)}), 0.0), 40.0), sk = pow(1.0 - max(dot(N, V), 0.0), 4.0), dull = 1.0 - 0.8 * colm * smoothstep(0.6, 0.9, N.y);
        col += ${g3(sky)} * (sp * (obs * 2.6 + colm * 0.25) + sk * obs * 0.35) * dull * min(1.0, dot(vC, vec3(0.6)) + 0.5);
        // the fire along the edges that face it
        col += ${g3(rim)} * pow(1.0 - abs(dot(N, V)), 2.5) * (0.25 + 0.75 * max(dot(normalize(N.xz + vec2(1e-4)), vec2(${f(sunH.x)}, ${f(sunH.y)})), 0.0)) * min(1.0, dot(vC, vec3(0.6))) * rock * 2.2;
        // lava near it: its light from below and beside
        float zh = texture2D(tZone, (vW.xz - uZ.xy) * uZ.z, 4.0).r;
        col += rock * ${g3(LAVA_L)} * min(zh, 0.42) * 14.0 * (0.6 + 0.4 * max(-N.y, 0.0) + 0.3 * (1.0 - abs(N.y)));
        // (round 2) what faces down takes the embers' glow from the ground under it; obsidian's edges catch the light it stands in
        // (the lamps' and the fire's, baked in its colour) and the lava's, as glass does at a glancing angle; the lightning, softly
        col += rock * vec3(0.55, 0.16, 0.04) * max(-N.y, 0.0) * 0.8;
        col += (vC * 1.4 + ${g3(LAVA_L)} * min(zh, 0.42) * 3.0) * pow(1.0 - abs(dot(N, V)), 4.0) * obs * 0.9;
        col += rock * vec3(0.5, 0.56, 0.85) * uLand * (0.15 + max(dot(N, normalize(vec3(${f(sunH.x)}, 0.9, ${f(sunH.y)}))), 0.0)) * 0.5;
        col = mix(col, ALP_MIST, alpMist(vW, dist));
        gl_FragColor = vec4(ddSafe(col), 1.0);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

// ---------------------------------------------------------------- lava (a flat sheet: lakes and rivers)
// Plates of black crust drifting apart over the glow, the seams between them bright, the hottest where the crust is
// thinnest. hi: the plates are real cells (their edges sharp, filtered as they near a pixel); medium: the grain's own
// field. flow: the drift (metres a second, x z); scale: the plates' size (1 / metres).
export function lavaMaterial(ctx, { hi = true, scale = 0.06, flow = [0.4, 0.15], heat = 1, fog = true } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: Object.assign(fogU(), { time: ctx.uTime, grain: { value: ctx.grain } }), fog, side: THREE.DoubleSide,
    vertexShader: `varying vec3 vW;
      #include <fog_pars_vertex>
      void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform float time; uniform sampler2D grain; varying vec3 vW;${SAFE}
      #include <fog_pars_fragment>
${hi ? `      // the plates: cells, the distance to the nearest edge (0 on a seam)
      vec2 plates(vec2 q) { vec2 i = floor(q), fr = fract(q); float d1 = 8.0, d2 = 8.0;
        for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) { vec2 g = vec2(float(a), float(b)), o = fract(sin(vec2(dot(i + g, vec2(127.1, 311.7)), dot(i + g, vec2(269.5, 183.3)))) * 43758.5453); o = 0.5 + 0.42 * sin(o * 6.2831 + time * 0.05); float d = length(g + o - fr); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
        return vec2(d2 - d1, d1); }` : ''}
      void main() {
        vec2 drift = vec2(${f(flow[0])}, ${f(flow[1])}) * time, p = (vW.xz - drift) * ${f(scale)};
        float a = texture2D(grain, p * 0.37 + 0.11).g, c = texture2D(grain, p * 1.9 + drift * 0.02).r;
        float pulse = 0.88 + 0.12 * sin(time * 0.7 + a * 20.0);
${hi ? `        vec2 pl = plates(p + (a - 0.5) * 0.6); float fw = fwidth(pl.x) + 1e-3, seam = 1.0 - smoothstep(0.0, 0.05 + fw * 1.5, pl.x), crust = smoothstep(0.08, 0.22, pl.x) * smoothstep(0.25, 0.5, a + 0.2);` : `        float b = texture2D(grain, p * 0.9 - drift * 0.01 + a * 0.1).g, v = a * 0.55 + b * 0.45, seam = 1.0 - smoothstep(0.0, 0.06 + fwidth(v) * 1.5, abs(v - 0.5)), crust = smoothstep(0.52, 0.66, v);`}
        vec3 hot = mix(vec3(1.3, 0.14, 0.01), vec3(1.7, 0.62, 0.13), smoothstep(0.3, 0.8, 1.0 - a)) * (0.7 + 0.5 * c) * pulse;
        vec3 col = mix(hot, vec3(0.03, 0.012, 0.01) + vec3(0.3, 0.04, 0.008) * (0.1 + 0.4 * c), crust);
        col += vec3(1.5, 0.5, 0.1) * seam * pulse * 0.9;
        gl_FragColor = vec4(ddSafe(col * ${f(heat, 2)}), 1.0);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
