// DEGEN DRIFT: the starway's materials (12-02, ruling 61; starwayplan.js says what each course asks for). Everything
// here is painted in the shader from each thing's own shape: no picture, no download, except the one photo set the
// deck's concrete soffit reads on HIGH (phototex.js, already in art/tex).
//   lightning  the storm's flashes: four slots on the CPU from the clock (deterministic), shared by every shader here.
//              Gentle by rule (Evrtek: nothing that blinds, no strobing): one flash starts at most every 1.6 s, it
//              rises over 0.18 s and dies away over about a second, and it only ever lights clouds from inside.
//   deck       the storm's top seen from above: an upper deck of billows with holes, the eye's ray carried on through
//              them to a lower, darker deck (true parallax: it is where that ray meets the lower level), flashes in both
//   towers     far cumulonimbus: one quad each turned to the eye, shaped in the shader (a stem, a crown or an anvil,
//              cauliflower lumps), lit from the light's side, silver-lined against it, lit from inside by the flashes
//   puffs      near cumulus: soft lobes turned to the eye, each lit as a ball; many make a turret or the storm's column
//   anvil      the underside of an anvil overhead (mammatus pouches) and its ragged edge; rain hanging under it
//   sky        the galaxy's band, a meteor now and then, the dawn's band; the aurora; the planet; moons with phases
//   hull       the deck's underside: painted steel box girder (stiffeners, splices, grime), concrete wings, the catwalk,
//              pools of light from the keel lamps, the storm's light from below
// Every painted line is the exact share of the pixel it covers (city.js FILTER_GLSL), and fades to its mean far off.
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import { SAFE } from '../glsafe.js?v=1.2.8';
import { FILTER_GLSL } from './city.js?v=1.2.8';
import { photoSet } from './phototex.js?v=1.2.8';

const g3 = (c) => `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`;
const v3 = (v) => `vec3(${v.x.toFixed(4)}, ${v.y.toFixed(4)}, ${v.z.toFixed(4)})`;
const f = (n, d = 4) => Number(n).toFixed(d);
const fogU = () => THREE.UniformsUtils.clone(THREE.UniformsLib.fog);
const hash = (a, b) => { const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x); };
export const FLASH_GLSL = `
uniform vec4 uF[4]; uniform vec4 uFR;
float swFlash(vec3 p, float spread) { float g = 0.0; for (int k = 0; k < 4; k++) { vec3 d = p - uF[k].xyz; float r = uFR[k] * spread; g += uF[k].w * exp(-dot(d, d) / (r * r)); } return g; }
`;
const FLASH_C = new THREE.Color(0.78, 0.82, 1.0);
const flashC = (S) => (S && S.P.flash.col ? new THREE.Color(S.P.flash.col) : FLASH_C); // (a course may tint its lightning: THUNDERHEAD's is violet inside the cloud)
// the world sky's colour just under the horizon by azimuth (world.js skyCol at h = -0.03): what shows past the deck's far edge
const HZ_GLSL = (ctx) => { const P = ctx.PAL, s = ctx.sun.clone().normalize(); return `
vec3 swHz(vec3 V) { vec3 d = normalize(vec3(V.x, -0.03, V.z)); float sa = max(dot(d, ${v3(s)}), 0.0);
  return mix(${g3(P.horizonAway)}, ${g3(P.horizonSun)}, clamp(pow(sa, 5.0) * 1.1, 0.0, 1.0)) + ${g3(P.sunLight)} * pow(sa, 60.0) * 0.8; }
// the air for what lies on the storm (the deck, its lumps, the turrets): the scene's fog, turning toward that colour far off,
// so the deck's edge (the far plane cuts it at 3.6 km) meets the sky without a line (after fog_pars_fragment)
#ifdef USE_FOG
#define SW_FD vFogDepth
#else
#define SW_FD 0.0
#endif
vec3 swAir(vec3 c, vec3 V, float dist, float fd) {
#ifdef USE_FOG
#ifdef FOG_EXP2
  float ff = 1.0 - exp(-fogDensity * fogDensity * fd * fd);
#else
  float ff = smoothstep(fogNear, fogFar, fd);
#endif
  return mix(c, mix(fogColor, swHz(V), smoothstep(1200.0, 3300.0, dist)), max(ff, smoothstep(2400.0, 3400.0, dist)));
#else
  return c;
#endif
}`; };

// the sky's own colour in a direction (world.js skyCol) and the air between: what a far thing in the sky turns into, so it
// melts into the sky behind it instead of turning into the fog's darker colour (a far skyway was a black line across the sky)
const SKY_GLSL = (ctx) => { const P = ctx.PAL, s = ctx.sun.clone().normalize(); return `
vec3 swSky(vec3 d) {
  float h = d.y, sa = max(dot(d, ${v3(s)}), 0.0);
  vec3 c = mix(${g3(P.horizonAway)}, ${g3(P.sky)}, smoothstep(-0.02, 0.28, h));
  c = mix(c, ${g3(P.zenith)}, smoothstep(0.28, 0.9, h));
  c = mix(c, ${g3(P.horizonSun)}, clamp(pow(sa, 5.0) * (1.0 - smoothstep(-0.05, 0.5, h)) * 1.1, 0.0, 1.0));
  return c;
}
#ifdef USE_FOG
#define SW_FDA vFogDepth
#else
#define SW_FDA 0.0
#endif
vec3 swAerial(vec3 c, vec3 V, float fd) {
#ifdef USE_FOG
#ifdef FOG_EXP2
  float ff = 1.0 - exp(-fogDensity * fogDensity * fd * fd);
#else
  float ff = smoothstep(fogNear, fogFar, fd);
#endif
  return mix(c, swSky(V), ff);
#else
  return c;
#endif
}
// (12-02 round 2b) how much of a skyway is there: it fades out from half a kilometre off and is gone by 1.1 km (farther,
// its 25 m are a line of a few pixels across the sky, and a player would take it for a wire), and its ends fade out the
// same way (m, from the builder): an arc that fades in and out of the air, no end ever seen. Its lamps and pods stay lit.
float swFade(vec3 P, float m) { return (1.0 - m) * (1.0 - smoothstep(500.0, 1100.0, length(P - cameraPosition))); }`; };

// a lit band (a far skyway's neon): world.js stripMaterial's way (its top edge lifted so it is never under a pixel and a
// half tall, and dimmed by as much), turning into the sky's colour far off, and fading out far off and at its ends (swFade)
export function bandMaterial(ctx, h) {
  return new THREE.ShaderMaterial({
    uniforms: Object.assign(fogU(), { uPx: ctx.uPx }), fog: true, side: THREE.DoubleSide, transparent: true, forceSinglePass: true,
    vertexShader: `attribute float aSide; attribute vec3 color; attribute float aMelt; uniform float uPx; varying vec3 vC; varying vec3 vW; varying float vMelt;
      #include <fog_pars_vertex>
      void main() {
        vec4 mv0 = modelViewMatrix * vec4(position, 1.0); float need = 1.6 * uPx * max(-mv0.z, 0.1), hh = ${f(h, 3)};
        vec4 wp = modelMatrix * vec4(position, 1.0); wp.y += aSide * max(0.0, need - hh); vW = wp.xyz;
        vC = color * pow(min(1.0, hh / need), 0.8); vMelt = aMelt;
        vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `varying vec3 vC; varying vec3 vW; varying float vMelt;
      #include <fog_pars_fragment>
      ${SKY_GLSL(ctx)}
      void main() { float al = swFade(vW, vMelt); if (al < 0.01) discard; gl_FragColor = vec4(swAerial(vC, normalize(vW - cameraPosition), SW_FDA * 1.25), al);
        #include <colorspace_fragment>
      }`,
  });
}

// ---------------------------------------------------------------- lightning
// spots: [[x, y, z, radius, weight]] where a flash may sit (inside a cell, a tower, the deck). Returns the uniforms.
export function lightning(ctx, S, spots) {
  const F = S.P.flash, every = Math.max(2, F.every), U = flashU(ctx); // (the same uniforms every material made before or after shares)
  if (!spots.length || !F.k) return U;
  const W = spots.reduce((a, s) => a + s[4], 0);
  const pick = (h) => { let a = h * W; for (const s of spots) { a -= s[4]; if (a <= 0) return s; } return spots[spots.length - 1]; };
  ctx.onFrame.push((t) => {
    const e0 = Math.floor(t / every);
    for (let q = 0; q < 4; q++) {
      const e = e0 - q, t0 = e * every + hash(e, 1) * (every - 1.6), tau = t - t0, sp = pick(hash(e, 2)), j = (hash(e, 5) - 0.5) * sp[3] * 0.8, j2 = (hash(e, 6) - 0.5) * sp[3] * 0.8;
      const rise = Math.min(1, Math.max(0, tau / 0.18)), env = tau < 0 ? 0 : rise * rise * (3 - 2 * rise) * Math.exp(-Math.max(0, tau - 0.18) / 0.55);
      U.uF.value[q].set(sp[0] + j, sp[1] + (hash(e, 7) - 0.5) * sp[3] * 0.3, sp[2] + j2, env * F.k * (0.55 + 0.45 * hash(e, 3)));
      U.uFR.value.setComponent(q, sp[3]);
    }
  });
  return U;
}
function flashU(ctx) { return (ctx.swF ||= { uF: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, -1e5, 0, 0)) }, uFR: { value: new THREE.Vector4(100, 100, 100, 100) } }); }

// ---------------------------------------------------------------- the deck: two layers of the storm's top
export function deck(ctx, S) {
  const PAL = ctx.PAL, A = S.P.air, L = S.L, lh = new THREE.Vector2(L.x, L.z).normalize(), hi = S.hi, sky = S.P.sky;
  const shade = PAL.fog.clone().lerp(PAL.zenith, 0.4).multiplyScalar(0.55), crest = PAL.skyAmb.clone().multiplyScalar(0.3).lerp(S.LC, 0.16), rim = S.LC.clone().multiplyScalar(0.42);
  const deep = PAL.zenith.clone().lerp(PAL.fog, 0.35).multiplyScalar(0.45), lowc = PAL.fog.clone().lerp(PAL.skyAmb, 0.2).multiplyScalar(0.55);
  const aur = sky.aurora ? new THREE.Color(0.08, 0.5, 0.32).multiplyScalar(0.16 * sky.aurora.k) : new THREE.Color(0, 0, 0), aaz = sky.aurora ? sky.aurora.az : 0;
  const dawn = PAL.horizonSun.clone().multiplyScalar(0.5 * (sky.sunrise || 0)), sun = ctx.sun.clone().normalize(), sh = new THREE.Vector2(sun.x, sun.z).normalize();
  const uWater = { value: 1 }; (ctx.switches.water ||= []).push(uWater);
  const cl = (q) => `(texture2D(grain, ${q}).g * 0.55 + texture2D(grain, (${q}) * 3.1 + 0.31).g * 0.3 + texture2D(grain, (${q}) * 9.7 + 0.7).g * 0.15)`;
  const c0 = 0.5 - A.cover * 0.32, c1 = c0 + 0.2;
  const mat = new THREE.ShaderMaterial({
    uniforms: Object.assign(fogU(), { grain: { value: ctx.grain }, time: ctx.uTime, uWater }, flashU(ctx)), fog: true,
    vertexShader: `varying vec3 vW;
      #include <fog_pars_vertex>
      void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D grain; uniform float time; uniform float uWater; varying vec3 vW;${SAFE}${FLASH_GLSL}
      #include <fog_pars_fragment>
      ${HZ_GLSL(ctx)}
      ${CLOUD_GLSL(ctx, S)}
      const vec2 LH = vec2(${f(lh.x)}, ${f(lh.y)}); const vec2 SH = vec2(${f(sh.x)}, ${f(sh.y)}); const vec2 AZ = vec2(${f(Math.sin(aaz))}, ${f(Math.cos(aaz))});
      void main() {
        vec3 V = normalize(vW - cameraPosition); float dist = length(vW - cameraPosition), far = smoothstep(1100.0, 3000.0, dist);
        vec2 wind = vec2(time * 1.9, time * 0.7), p = vW.xz + wind;
        vec2 slide = V.xz / max(-V.y, 0.22) * ${f(A.relief, 1)} * (1.0 - far); // (held short at grazing angles: further, it smears)
        vec2 q = p * 0.00055; float b = ${cl('q')};
        q = (p - slide * b) * 0.00055; b = ${cl('q')};
${hi ? `        q = (p - slide * b) * 0.00055; b = ${cl('q')};
        float b2 = ${cl('q + LH * 0.012')};` : `        float b2 = texture2D(grain, q + LH * 0.02).g * 0.55 + b * 0.45;`}
        b = mix(b, 0.5, far * 0.55);
        float cover = smoothstep(${f(c0)}, ${f(c1)}, b) * (1.0 - far * 0.4) + far * 0.4;
        float toL = clamp((b - b2) * 6.0 + 0.5, 0.0, 1.0), crestK = smoothstep(0.42, 0.82, b);
        // the upper deck lit as every cloud here is (cloudLit): its billows' slope toward the light from how they rise
        vec3 Nd = normalize(vec3(LH.x * (b - b2) * 9.0, 1.0, LH.y * (b - b2) * 9.0));
        vec3 top = mix(${g3(shade)}, cloudLit(Nd, 0.3 + 0.7 * crestK, 0.0, 0.0, toL, vW - vec3(0.0, 1e4, 0.0)), 0.35 + 0.65 * crestK);
        top += ${g3(rim)} * toL * crestK * 0.35;
        float vz = max(dot(normalize(V.xz), AZ), 0.0), vs = max(dot(normalize(V.xz), SH), 0.0);
        top += ${g3(aur)} * crestK * (0.35 + 0.65 * vz * vz);
        top += ${g3(dawn)} * crestK * pow(vs, 3.0) * (0.3 + 0.7 * toL);
        // the lower deck, where the eye's ray meets it through the holes (its own slower drift)
        vec2 p2 = vW.xz + V.xz / max(-V.y, 0.07) * ${f(A.gap, 1)}, q2 = (p2 + wind * 0.5) * 0.0011;
        float c2 = texture2D(grain, q2).g * 0.65 + texture2D(grain, q2 * 3.3 + 0.2).g * 0.35;
        vec3 low = mix(${g3(deep)}, ${g3(lowc)}, smoothstep(0.32, 0.78, c2));
        // the storm's flashes: through the upper deck's thin places, and spread on the lower
        float g1 = swFlash(vec3(vW.x, vW.y - 25.0, vW.z), 1.0) * (0.3 + 0.7 * (1.0 - smoothstep(0.3, 0.72, b)));
        float g2 = swFlash(vec3(p2.x, vW.y - ${f(A.gap * 0.7, 1)}, p2.y), 1.35) * (0.6 + 0.4 * c2);
        low += ${g3(flashC(S))} * g2 * 0.55 * uWater;
        top += ${g3(flashC(S))} * g1 * 0.45 * uWater;
        vec3 c = mix(low, top, cover);
        c = swAir(c, V, dist, SW_FD);
        gl_FragColor = vec4(ddSafe(c), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const g = new THREE.PlaneGeometry(9000, 9000, 1, 1); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, mat); m.position.set(ctx.bbox.cx, S.top, ctx.bbox.cz); m.name = 'sw-deck'; m.frustumCulled = false; m.userData.mirror = 0;
  ctx.root.add(m); ctx.noReflect.push(m);
  return m;
}

// the shared lighting of a cloud's body (towers, puffs, the anvil): N the normal, h how high in the cloud (0..1),
// thin how near its edge, back how much the light stands behind it, P where the light falls (for the flashes)
const CLOUD_GLSL = (ctx, S) => {
  const PAL = ctx.PAL, amb = PAL.skyAmb.clone().multiplyScalar(0.26), base = PAL.zenith.clone().lerp(PAL.fog, 0.5).multiplyScalar(0.55), sky = S.P.sky;
  const aur = sky.aurora ? new THREE.Color(0.1, 0.6, 0.38).multiplyScalar((sky.aurora.lit ?? 0.12) * sky.aurora.k) : new THREE.Color(0, 0, 0), az = sky.aurora ? sky.aurora.az : 0;
  return `
const vec3 CL_L = ${v3(S.L)}; const vec3 CL_AZ = normalize(vec3(${f(Math.sin(az))}, 0.6, ${f(Math.cos(az))}));
vec3 cloudLit(vec3 N, float h, float thin, float back, float detail, vec3 P) {
  float d = clamp(dot(N, CL_L) * 0.55 + 0.45, 0.0, 1.0) * (0.55 + 0.45 * detail);
  vec3 c = ${g3(base)} * (0.6 + 0.4 * h) + ${g3(amb)} * (0.35 + 0.65 * clamp(N.y * 0.5 + 0.5, 0.0, 1.0)) * (0.5 + 0.5 * h);
  c += ${g3(S.LC)} * d * (0.25 + 0.75 * h) * 0.62;
  c += ${g3(S.LC)} * back * thin * 1.1; // the silver lining: the light behind the cloud shows through its edges
  c += ${g3(aur)} * clamp(dot(N, CL_AZ), 0.0, 1.0) * (0.3 + 0.7 * h);
  c += ${g3(flashC(S))} * swFlash(P, 1.0) * (0.45 + 0.55 * thin) * 0.6;
  return c;
}`;
};

// ---------------------------------------------------------------- far towers: cumulonimbus, one quad each
// list: [[x, z, height, stem half-width, anvil 0..1, seed]] (their feet sink 40 m into the deck)
export function towers(ctx, S, list) {
  if (!list.length) return null;
  const n = list.length, aT = new Float32Array(n * 4), aS = new Float32Array(n * 4);
  list.forEach(([x, z, H, W, anv, seed], i) => { const Wq = Math.max(W * 1.5, anv ? H * 0.55 + W : W * 1.5); aT.set([x, S.top - 40, z, H], i * 4); aS.set([W, Wq, anv, seed], i * 4); });
  const g = new THREE.PlaneGeometry(2, 1, 1, 1); g.translate(0, 0.5, 0);
  const ig = new THREE.InstancedBufferGeometry(); ig.index = g.index; ig.setAttribute('position', g.attributes.position); ig.setAttribute('aT', new THREE.InstancedBufferAttribute(aT, 4)); ig.setAttribute('aS', new THREE.InstancedBufferAttribute(aS, 4)); ig.instanceCount = n;
  const haze = ctx.PAL.fog.clone().lerp(ctx.PAL.horizonAway, 0.55), hs = ctx.PAL.fogSun.clone().lerp(ctx.PAL.horizonSun, 0.3), sun = ctx.sun.clone().normalize();
  const mat = new THREE.ShaderMaterial({
    uniforms: Object.assign({ grain: { value: ctx.grain }, time: ctx.uTime }, flashU(ctx)), alphaToCoverage: true, fog: false,
    vertexShader: `attribute vec4 aT; attribute vec4 aS; varying vec2 vQ; varying vec3 vW; varying vec4 vS; varying vec3 vR; varying vec3 vC; varying float vH;
      void main() {
        vec2 to = normalize(cameraPosition.xz - aT.xz + vec2(1e-3)); vec3 R = vec3(-to.y, 0.0, to.x);
        vec3 wp = vec3(aT.x, aT.y, aT.z) + R * position.x * aS.y + vec3(0.0, position.y * aT.w * 1.15, 0.0);
        vQ = vec2(position.x, position.y * 1.15); vW = wp; vS = aS; vR = R; vC = vec3(to.x, 0.0, to.y); vH = aT.w;
        gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
      }`,
    fragmentShader: `uniform sampler2D grain; uniform float time; varying vec2 vQ; varying vec3 vW; varying vec4 vS; varying vec3 vR; varying vec3 vC; varying float vH;${SAFE}${FLASH_GLSL}
      ${CLOUD_GLSL(ctx, S)}
      const vec3 SUNV = ${v3(sun)};
      float lumps(vec2 m, float seed) { return (texture2D(grain, m / 300.0 + vec2(seed * 7.1, seed * 3.3 - time * 0.0004)).g - 0.5) * 0.55 + (texture2D(grain, m / 85.0 + vec2(seed * 2.7, seed * 5.9)).g - 0.5) * 0.3 + (texture2D(grain, m / 26.0 + seed).g - 0.5) * 0.12; }
      void main() {
        float u = vQ.x, v = vQ.y, Wq = vS.y, H = vH, seed = vS.w, anv = vS.z, ws = vS.x / Wq;
        vec2 m = vec2(u * Wq, v * H);
        float lp = lumps(m, seed);
        // the cloud's half-width at this height (a share of the quad): a stem that swells, an anvil that spreads
        float w = ws * (0.78 + 0.28 * smoothstep(0.0, 0.35, v) + (texture2D(grain, vec2(v * 1.3 + seed, seed * 1.7)).g - 0.5) * 0.45);
        float flare = anv * smoothstep(0.58, 0.8, v); w = mix(w, 0.95, flare);
        float top = mix(0.74 + 0.22 * sqrt(max(0.0, 1.0 - u * u / max(w * w, 1e-4))), 0.88 + 0.1 * exp(-u * u / max(ws * ws * 2.2, 1e-4)), anv);
        float dx = (w - abs(u)) * Wq, dy = (top - v) * H;
        float d = min(dx, dy);
        float under = 0.66 + 0.06 * (texture2D(grain, vec2(u * 2.0 + seed, seed)).g - 0.5);
        if (anv > 0.0 && abs(u) > ws * 1.05) d = min(d, (v - under) * H * 1.5);
        d += lp * (60.0 + 0.12 * Wq * (0.5 + flare));
        float soft = mix(5.0, 55.0, flare * smoothstep(ws, 0.95, abs(u))) + fwidth(d) * 1.5;
        float a = smoothstep(-soft * 0.3, soft, d);
        if (a < 0.1) discard;
        // the fake body: round across, its top looking up, the anvil's underside looking down
        float nx = clamp(u / max(w, 0.02), -1.0, 1.0) * (1.0 - flare * 0.7);
        float ny = clamp(1.0 - dy / (0.22 * H), 0.0, 1.0) * 0.85 - (anv > 0.0 && abs(u) > ws * 1.05 ? 0.6 * clamp(1.0 - (v - under) * H / 60.0, 0.0, 1.0) : 0.0);
        vec3 n3 = normalize(vec3(nx, ny, sqrt(max(0.06, 1.0 - nx * nx - ny * ny))));
        vec3 N = vR * n3.x + vec3(0.0, 1.0, 0.0) * n3.y + vC * n3.z;
        float lt = lumps(m + vec2(dot(CL_L, vR), CL_L.y) * 22.0, seed), detail = clamp((lp - lt) * 3.5 + 0.5, 0.0, 1.0);
        float thin = 1.0 - smoothstep(0.0, 90.0, d), back = pow(max(dot(-vC, CL_L), 0.0), 3.0);
        float h = clamp(v / 0.9, 0.0, 1.0);
        vec3 c = cloudLit(N, h, thin, back, detail, vW - vC * dx * 0.4);
        // the far air: the foot sinks into the haze, toward the sun the haze is the dawn's
        float dist = length(vW - cameraPosition), hz = (1.0 - exp(-dist * 0.00045)) * 0.5 * (1.0 - 0.5 * smoothstep(0.15, 0.9, v)); // (its lit face still reads at 3 km: a storm that size is seen from a hundred)
        float sv = pow(max(dot(normalize(vW - cameraPosition).xz, normalize(SUNV.xz)), 0.0), 4.0);
        c = mix(c, mix(${g3(haze)}, ${g3(hs)}, sv * 0.35), hz);
        gl_FragColor = vec4(ddSafe(c), a);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(ig, mat); mesh.name = 'sw-towers'; mesh.frustumCulled = false; mesh.renderOrder = -0.5;
  ctx.root.add(mesh); ctx.noReflect.push(mesh); (ctx.layers.sky ||= []).push(mesh);
  return mesh;
}

// ---------------------------------------------------------------- near cumulus: soft lobes turned to the eye
// items: [x, y, z, r, axisX, axisZ, baseY, topY, seed]
export function puffs(ctx, S, items, { name = 'sw-puffs' } = {}) {
  if (!items.length) return null;
  const n = items.length, aP = new Float32Array(n * 4), aT = new Float32Array(n * 4), aK = new Float32Array(n);
  items.forEach(([x, y, z, r, ax, az, b0, b1, sd], i) => { aP.set([x, y, z, r], i * 4); aT.set([ax, az, b0, b1], i * 4); aK[i] = sd; });
  const g = new THREE.PlaneGeometry(2, 2, 1, 1);
  const ig = new THREE.InstancedBufferGeometry(); ig.index = g.index; ig.setAttribute('position', g.attributes.position); ig.setAttribute('aP', new THREE.InstancedBufferAttribute(aP, 4)); ig.setAttribute('aT', new THREE.InstancedBufferAttribute(aT, 4)); ig.setAttribute('aK', new THREE.InstancedBufferAttribute(aK, 1)); ig.instanceCount = n;
  const mat = new THREE.ShaderMaterial({
    uniforms: Object.assign(fogU(), { grain: { value: ctx.grain }, time: ctx.uTime }, flashU(ctx)), alphaToCoverage: true, fog: true,
    vertexShader: `attribute vec4 aP; attribute vec4 aT; attribute float aK; varying vec2 vQ; varying vec3 vW; varying vec3 vCtr; varying vec4 vT; varying float vK; varying float vR;
      #include <fog_pars_vertex>
      void main() {
        vec3 rt = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        vec3 wp = aP.xyz + (rt * position.x + up * position.y) * aP.w;
        vQ = position.xy; vW = wp; vCtr = aP.xyz; vT = aT; vK = aK; vR = aP.w;
        vec4 mvPosition = viewMatrix * vec4(wp, 1.0); mvPosition.z += min(aP.w * 0.45, max(0.0, -mvPosition.z - aP.w * 1.2) * 0.5); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D grain; uniform float time; varying vec2 vQ; varying vec3 vW; varying vec3 vCtr; varying vec4 vT; varying float vK; varying float vR;${SAFE}${FLASH_GLSL}
      #include <fog_pars_fragment>
      ${HZ_GLSL(ctx)}
      ${CLOUD_GLSL(ctx, S)}
      void main() {
        float r2 = dot(vQ, vQ), e = (texture2D(grain, vQ * 0.31 + vec2(vK * 7.3, vK * 3.1 + time * 0.002)).g - 0.5) * 0.42 + (texture2D(grain, vQ * 0.9 + vK * 5.0).g - 0.5) * 0.16;
        float rr = sqrt(r2) + e, fw = fwidth(rr) * 1.5;
        // a soft edge made of a ragged one: fine noise moves the edge itself (crisp per pixel: a wide soft alpha bands under
        // alpha-to-coverage), fading out where the lobe is too small on screen for it to hold still; never reaching the quad's edge
        float dn = (texture2D(grain, vQ * 1.9 + vK * 13.0).g - 0.5) * (1.0 - smoothstep(0.02, 0.08, fwidth(vQ.x)));
        float a = (1.0 - smoothstep(0.84 - fw, 0.88 + fw, rr + dn * 0.14)) * (1.0 - smoothstep(0.88, 0.99, sqrt(r2)));
        // the foot frays into the deck it rises from (a ragged line, not a gradient)
        float ft = smoothstep(vT.z - vR * 0.15, vT.z + vR * 0.55, vW.y), fn = texture2D(grain, vec2(vW.x + vW.z, vW.y * 1.7) * 0.011 + vK).g;
        a *= smoothstep(0.0, 0.2, ft * 1.5 - fn * 0.6);
        if (a < 0.1) discard;
        vec3 rt = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), fw3 = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
        float nz = sqrt(max(0.0, 1.0 - min(r2, 1.0)));
        // the lobe's own round, bent outward from the column it belongs to
        vec3 out3 = vec3(vCtr.x - vT.x, 0.0, vCtr.z - vT.y); float ol = length(out3); out3 = ol > 0.01 ? out3 / ol : vec3(0.0);
        // (the lobe's own round only in part: the column's form leads, so the lobes read as one cloud, not a heap of balls)
        vec3 N = normalize((rt * vQ.x + up * vQ.y) * 0.05 + fw3 * 0.7 + out3 * 0.7 + vec3(0.0, 0.4, 0.0)); // (no lobe its own ball: lit against the light, each one's round made a dark middle and a bright rim)
        // the lobe's own smaller billows (a cumulus is lobes on lobes): its round bent by the grain's slope
        vec2 gq = vQ * 0.45 + vK * 11.0; float g0 = texture2D(grain, gq).g, gx = texture2D(grain, gq + vec2(0.04, 0.0)).g, gy = texture2D(grain, gq + vec2(0.0, 0.04)).g;
        N = normalize(N + (rt * (g0 - gx) + up * (g0 - gy)) * 2.2 * nz);
        float h = clamp((vW.y - vT.z) / max(vT.w - vT.z, 1.0), 0.0, 1.0);
        float sil = 1.0 - abs(dot(out3, fw3)), back = pow(max(dot(-fw3, CL_L), 0.0), 3.0);
        // (the lining only on the side of a lobe that faces out of the cloud: the edges a lobe turns to its neighbours stay
        // unlit, so the lobes read as one body)
        vec3 ow = normalize(out3 + vec3(0.0, 0.3 + 0.9 * h, 0.0)); vec2 os = vec2(dot(ow, rt), dot(ow, up)); float face = dot(normalize(vQ + 1e-4), normalize(os + 1e-4));
        float thin = smoothstep(0.5, 0.92, rr) * sil * sil * smoothstep(-0.1, 0.6, face); // (and only on lobes at the cloud's sides as seen) // (the silver lining on the cloud's outline, not round every lobe)
        float det = texture2D(grain, vQ * 0.5 + vK * 9.0 + vec2(dot(CL_L, rt), dot(CL_L, up)) * 0.06).g;
        vec3 c = cloudLit(N, h, thin, back, det, vCtr + N * vR * 0.3);
        c *= 0.95 + 0.05 * nz + (det - 0.5) * 0.12; // (and a little of the lobe's own texture)
        c += ${g3(flashC(S))} * swFlash(vCtr - vec3(0.0, vR * 1.2, 0.0), 1.5) * clamp(0.45 - N.y * 0.55, 0.0, 1.0) * 0.35; // (the flashes in the deck under it light its underside)
        c = swAir(c, normalize(vW - cameraPosition), length(vW - cameraPosition), SW_FD);
        gl_FragColor = vec4(ddSafe(c), a);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(ig, mat); mesh.name = name; mesh.frustumCulled = false;
  ctx.root.add(mesh); ctx.noReflect.push(mesh); (ctx.layers.sky ||= []).push(mesh);
  return mesh;
}
// a cumulus turret: lobes in rings up a column, wider at the foot, a rounded crown (puff items). 12-02 round 2: fewer,
// larger lobes (many small ones read as cauliflower)
export function turret(R, x, z, baseY, topY, rad, out, { lean = [0, 0], crown = 1, foot = baseY } = {}) {
  const H = topY - baseY, rings = Math.max(2, Math.round(H / (rad * 1.0)));
  for (let k = 0; k <= rings; k++) {
    const t = k / rings, y = baseY + H * t, w = rad * (1.05 - 0.45 * t * t) * (0.85 + R() * 0.3), m = Math.max(3, Math.round(w * 6.28 / (rad * 1.15)));
    for (let j = 0; j < m; j++) {
      const a = (j + R() * 0.6) / m * 6.283, rr = w * (0.55 + R() * 0.35), pr = rad * (0.75 + 0.3 * R()) * (1 - 0.25 * t);
      out.push([x + Math.cos(a) * rr + lean[0] * t * H, y + R() * rad * 0.3, z + Math.sin(a) * rr + lean[1] * t * H, pr, x, z, foot, topY, R()]);
    }
  }
  for (let j = 0; j < 3 + crown * 3; j++) { const a = R() * 6.283, rr = rad * 0.35 * R(); out.push([x + Math.cos(a) * rr + lean[0] * H, topY + rad * (0.0 + R() * 0.25), z + Math.sin(a) * rr + lean[1] * H, rad * (0.6 + R() * 0.3), x, z, foot, topY, R()]); }
  return out;
}

// ---------------------------------------------------------------- the cell's column: one body of rising cloud
// THUNDERHEAD's storm cell, the road wound round it: a column of cloud (lumpy, turning slowly, its billows rising up it),
// fraying into the deck at its foot; lit as every cloud here is, and lit from inside by the flashes
export function pillar(ctx, S, { x, z, r, y0, y1 }) {
  const g = new THREE.CylinderGeometry(1, 1, 1, 48, 36, true); g.translate(0, 0.5, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: Object.assign(fogU(), { grain: { value: ctx.grain }, time: ctx.uTime }, flashU(ctx)), alphaToCoverage: true, fog: true, side: THREE.DoubleSide,
    vertexShader: `uniform float time; varying vec3 vW; varying vec3 vN; varying vec2 vA;
      #include <fog_pars_vertex>
      float lump(float a, float h) { return sin(a * 3.0 + h * 9.0 - time * 0.21) * 0.5 + sin(a * 5.0 - h * 14.0 + time * 0.13 + 1.7) * 0.3 + sin(a * 8.0 + h * 23.0 - time * 0.34) * 0.2; }
      void main() {
        float h = position.y, a = atan(position.z, position.x) + time * 0.04 * (1.0 - h * 0.4);
        float fl = smoothstep(0.55, 1.0, h), ft = 1.0 - h, R = ${f(r, 2)} * (0.92 + 0.6 * ft * ft * ft * ft + 4.5 * fl * fl * fl) * (1.0 + 0.16 * lump(a, h)); // (a funnel: it spreads into the deck at its foot and opens up into the anvil)
        float dR = ${f(r, 2)} * 0.13 * (cos(a * 3.0 + h * 9.0 - time * 0.21) * 1.5 + cos(a * 5.0 - h * 14.0 + time * 0.13 + 1.7) * 1.5 + cos(a * 8.0 + h * 23.0 - time * 0.34) * 1.6);
        vec3 radial = vec3(cos(a), 0.0, sin(a)), tang = vec3(-sin(a), 0.0, cos(a));
        vec3 wp = vec3(${f(x, 2)}, ${f(y0, 2)}, ${f(z, 2)}) + radial * R + vec3(0.0, h * ${f(y1 - y0, 2)}, 0.0);
        vN = normalize(radial * R - tang * dR * 0.6 + vec3(0.0, 0.25, 0.0)); vW = wp; vA = vec2(a, h);
        vec4 mvPosition = viewMatrix * vec4(wp, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D grain; uniform float time; varying vec3 vW; varying vec3 vN; varying vec2 vA;${SAFE}${FLASH_GLSL}
      #include <fog_pars_fragment>
      ${HZ_GLSL(ctx)}
      ${CLOUD_GLSL(ctx, S)}
      void main() {
        vec3 V = normalize(cameraPosition - vW), N = normalize(vN);
        float face = abs(dot(N, V));
        // the billows rising up it, wound a little as it turns
        vec2 q = vec2(vA.x * 0.32 + vA.y * 0.6, vA.y * ${f((y1 - y0) / 140, 3)} - time * 0.012);
        float b = texture2D(grain, q).g * 0.45 + texture2D(grain, q * 2.7 + 0.31).g * 0.3 + texture2D(grain, q * 7.9 + 0.57).g * 0.25; // (a finer billow too: it is seen from a few metres)
        // cloud above (the cell's base, opening up into the anvil), rain below it: a shaft of heavy rain hanging from the
        // cloud down into the deck, a veil in streaks falling, thinner at its edges, the lightning lit inside it
        float cl = smoothstep(0.42, 0.62, vA.y + (b - 0.5) * 0.25);
        float st = texture2D(grain, vec2(vA.x * 3.2, vA.y * ${f((y1 - y0) / 520, 3)} + time * 0.4)).g * 0.6 + texture2D(grain, vec2(vA.x * 7.6 + 0.37, vA.y * ${f((y1 - y0) / 330, 3)} + time * 0.6)).g * 0.4;
        float aC = smoothstep(0.1, 0.32, face + (b - 0.5) * 0.7); // (its outline ragged, not a pipe's)
        float aR = smoothstep(0.0, 0.75, face) * (0.34 + 0.5 * smoothstep(0.25, 0.8, st)) * (0.6 + 0.4 * smoothstep(0.0, 0.3, vA.y)) * 1.1;
        float a = mix(aR, aC, cl);
        a *= smoothstep(0.0, 0.2, vA.y * 4.0 - (texture2D(grain, vec2(vA.x * 0.5, 0.2)).g) * 0.6); // the foot frays into the deck
        if (a < 0.1) discard;
        float thin = 1.0 - smoothstep(0.15, 0.55, face), back = pow(max(dot(V, -CL_L), 0.0), 3.0);
        float band = texture2D(grain, vec2(vA.x * 0.16 - vA.y * 0.9, vA.y * ${f((y1 - y0) / 60, 3)} - time * 0.02)).g;
        vec3 c = cloudLit(normalize(N + vec3(0.0, (band - 0.5) * 0.9, 0.0)), 0.25 + 0.6 * vA.y, thin, back, b, vW - N * 4.0) * (0.62 + 0.7 * b * (0.6 + 0.4 * band)); // (billows and the bands they wind in)
        vec3 rn = cloudLit(N, 0.15, 1.0, back * 0.5, st, vW) * (0.42 + 0.3 * st); // (rain: grey, darker than its cloud, no billows)
        c = mix(rn, c, cl);
        c = swAir(c, -V, length(vW - cameraPosition), SW_FD);
        gl_FragColor = vec4(ddSafe(c), a);
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(g, mat); m.name = 'sw-cell'; m.frustumCulled = false;
  ctx.root.add(m); ctx.noReflect.push(m); (ctx.layers.sky ||= []).push(m);
  return m;
}

// ---------------------------------------------------------------- the anvil overhead: its underside and its edge
export function anvil(ctx, S, { x, z, y, r }) {
  const PAL = ctx.PAL, base = PAL.zenith.clone().lerp(PAL.fog, 0.55).multiplyScalar(0.85), lit = PAL.skyAmb.clone().multiplyScalar(0.3), edgeL = S.LC.clone().multiplyScalar(0.4), haze = ctx.PAL.fog.clone().lerp(ctx.PAL.horizonAway, 0.5);
  const parts = [];
  const disc = new THREE.CircleGeometry(r, 72); disc.rotateX(Math.PI / 2); parts.push(disc); // (faces down)
  const mat = new THREE.ShaderMaterial({
    uniforms: Object.assign({ grain: { value: ctx.grain }, time: ctx.uTime }, flashU(ctx)), alphaToCoverage: true, fog: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vW; void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }',
    fragmentShader: `uniform sampler2D grain; uniform float time; varying vec3 vW;${SAFE}${FLASH_GLSL}
      const vec2 C0 = vec2(${f(x, 1)}, ${f(z, 1)});
      void main() {
        vec2 p = vW.xz - C0; float rr = length(p) / ${f(r, 1)};
        float edge = rr + (texture2D(grain, p * 0.0009 + 0.3).g - 0.5) * 0.35 + (texture2D(grain, p * 0.004).g - 0.5) * 0.12;
        float a = 1.0 - smoothstep(0.72, 0.98, edge); if (a < 0.1) discard;
        // mammatus: pouches hanging under the anvil in patches, of uneven sizes (cells warped by the grain), darker round each
        vec2 wq = vW.xz + vec2(time * 0.6, 0.0); wq += (vec2(texture2D(grain, wq * 0.0021).g, texture2D(grain, wq * 0.0021 + 0.5).g) - 0.5) * 70.0;
        vec2 cp = wq / 52.0, ci = floor(cp); float best = 9.0; vec2 bo = vec2(0.0);
        for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 o = vec2(float(i), float(j)), h = fract(sin(vec2(dot(ci + o, vec2(127.1, 311.7)), dot(ci + o, vec2(269.5, 183.3)))) * 43758.5453); vec2 dd = ci + o + h - cp; float dl = dot(dd, dd); if (dl < best) { best = dl; bo = dd; } }
        float fade = clamp(1.0 - fwidth(cp.x) * 3.0, 0.0, 1.0) * smoothstep(0.85, 0.35, rr) * smoothstep(0.42, 0.68, texture2D(grain, vW.xz * 0.0011 + 0.17).g) * 0.75;
        float pouch = sqrt(best), rim = smoothstep(0.15, 0.8, pouch);
        vec3 c = ${g3(base)} * (1.0 - 0.38 * fade * rim) + ${g3(lit)} * (1.0 - rr * 0.6) * (1.0 - 0.3 * fade * rim);
        c += ${g3(edgeL)} * smoothstep(0.45, 0.95, edge); // the thin edge, the moon's light through it
        c += ${g3(flashC(S))} * swFlash(vec3(vW.x, vW.y - 60.0, vW.z), 2.2) * (0.35 + 0.4 * fade * (1.0 - rim)) * 0.5;
        float dist = length(vW - cameraPosition); c = mix(c, ${g3(haze)}, (1.0 - exp(-dist * 0.0005)) * 0.7);
        gl_FragColor = vec4(ddSafe(c), a);
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(parts[0], mat); m.position.set(x, y, z); m.name = 'sw-anvil'; m.frustumCulled = false; m.renderOrder = -0.45;
  ctx.root.add(m); ctx.noReflect.push(m); (ctx.layers.sky ||= []).push(m);
  return m;
}

// rain hanging in curtains: [[x, z, width, top, bottom, seed]], each turned to the eye about the vertical
export function rain(ctx, S, list) {
  if (!list.length) return null;
  const n = list.length, aR = new Float32Array(n * 4), aB = new Float32Array(n * 4);
  list.forEach(([x, z, w, y1, y0, sd], i) => { aR.set([x, y0, z, y1 - y0], i * 4); aB.set([w, sd, 0, 0], i * 4); });
  const g = new THREE.PlaneGeometry(2, 1, 1, 1); g.translate(0, 0.5, 0);
  const ig = new THREE.InstancedBufferGeometry(); ig.index = g.index; ig.setAttribute('position', g.attributes.position); ig.setAttribute('aR', new THREE.InstancedBufferAttribute(aR, 4)); ig.setAttribute('aB', new THREE.InstancedBufferAttribute(aB, 4)); ig.instanceCount = n;
  const col = ctx.PAL.fog.clone().lerp(ctx.PAL.skyAmb, 0.35).multiplyScalar(0.55);
  const mat = new THREE.ShaderMaterial({
    uniforms: Object.assign(fogU(), { grain: { value: ctx.grain }, time: ctx.uTime }, flashU(ctx)), transparent: true, depthWrite: false, fog: true,
    vertexShader: `attribute vec4 aR; attribute vec4 aB; varying vec2 vQ; varying vec3 vW; varying vec4 vB; varying float vH;
      #include <fog_pars_vertex>
      void main() { vec2 to = normalize(cameraPosition.xz - aR.xz + vec2(1e-3)); vec3 R = vec3(-to.y, 0.0, to.x); vec3 wp = aR.xyz + R * position.x * aB.x + vec3(0.0, position.y * aR.w, 0.0);
        vQ = position.xy; vW = wp; vB = aB; vH = aR.w; vec4 mvPosition = viewMatrix * vec4(wp, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D grain; uniform float time; varying vec2 vQ; varying vec3 vW; varying vec4 vB; varying float vH;${SAFE}${FLASH_GLSL}
      #include <fog_pars_fragment>
      void main() {
        float sx = vQ.x * vB.x, sy = vQ.y * vH;
        float st = texture2D(grain, vec2(sx / 9.0 + vB.y * 9.0, sy / 160.0 + time * 0.09)).g * 0.6 + texture2D(grain, vec2(sx / 31.0 + vB.y, sy / 400.0 + time * 0.05)).g * 0.6;
        float a = smoothstep(0.45, 0.9, st) * (1.0 - smoothstep(0.55, 1.0, abs(vQ.x))) * smoothstep(0.0, 0.25, vQ.y) * (1.0 - smoothstep(0.82, 1.0, vQ.y)) * 0.32;
        vec3 c = ${g3(col)} + ${g3(flashC(S))} * swFlash(vW, 1.6) * 0.3;
        gl_FragColor = vec4(ddSafe(c), a);
        #include <fog_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(ig, mat); mesh.name = 'sw-rain'; mesh.frustumCulled = false; mesh.renderOrder = -0.3;
  ctx.root.add(mesh); ctx.noReflect.push(mesh); (ctx.layers.sky ||= []).push(mesh);
  return mesh;
}

// ---------------------------------------------------------------- the sky: the galaxy, meteors, the dawn's band
export function skyLayer(ctx, S) {
  const sk = S.P.sky, sun = ctx.sun.clone().normalize(), GN = new THREE.Vector3(0.42, 0.55, -0.72).normalize(), GA = new THREE.Vector3(0, 1, 0).cross(GN).normalize(), GB = GN.clone().cross(GA);
  const dawn = ctx.PAL.horizonSun.clone(), rose = ctx.PAL.horizonSun.clone().lerp(new THREE.Color('#ff5a8a'), 0.5);
  const mat = new THREE.ShaderMaterial({
    uniforms: { grain: { value: ctx.grain }, time: ctx.uTime, stars: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide, fog: false,
    vertexShader: 'varying vec3 vDir; void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vDir = wp.xyz - cameraPosition; vec4 p = projectionMatrix * viewMatrix * wp; gl_Position = p.xyww; }', // (on the far plane, as the world's sky is; its directions taken from the eye)
    fragmentShader: `uniform sampler2D grain; uniform float time; uniform float stars; varying vec3 vDir;${SAFE}
      const vec3 GN = ${v3(GN)}; const vec3 GA = ${v3(GA)}; const vec3 GB = ${v3(GB)}; const vec3 SUN = ${v3(sun)};
      float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
      void main() {
        vec3 d = normalize(vDir); vec3 c = vec3(0.0); float up = smoothstep(0.0, 0.14, d.y);
${sk.milky ? `        // the galaxy edge on: a band of light with star clouds and dark lanes down its middle
        { float gd = dot(d, GN); vec2 gp = vec2(atan(dot(d, GA), dot(d, GB)), gd);
          float n1 = texture2D(grain, gp * vec2(0.9, 3.5) + 0.17).g, n2 = texture2D(grain, gp * vec2(3.1, 11.0) + 0.61).g, dust = texture2D(grain, gp * vec2(1.7, 9.0) + 0.37).g;
          float band = exp(-gd * gd / 0.018) * (0.55 + 0.45 * sin(gp.x * 1.3 + 0.8));
          float lane = exp(-pow(gd - (dust - 0.5) * 0.06, 2.0) / 0.0009) * smoothstep(0.35, 0.65, dust);
          float sc = smoothstep(0.35, 0.8, n1 * 0.6 + n2 * 0.4), fine = smoothstep(0.62, 0.8, texture2D(grain, gp * vec2(14.0, 40.0)).r);
          c += vec3(0.55, 0.58, 0.8) * band * (0.25 + 0.75 * sc) * (1.0 - 0.85 * lane) * 0.16 * ${f(sk.milky, 3)};
          c += vec3(0.8, 0.8, 1.0) * fine * band * 0.1 * ${f(sk.milky, 3)}; }
` : ''}${sk.sunrise ? `        // the dawn: a hot band along the horizon under the sun, rose over it, the blue hour above
        { float sa = max(dot(normalize(d.xz), normalize(SUN.xz)), 0.0), hb = exp(-pow(max(d.y, -0.02) - 0.005, 2.0) / 0.0006);
          c += ${g3(dawn)} * hb * pow(sa, 6.0) * 0.55 * ${f(sk.sunrise, 3)};
          c += ${g3(rose)} * exp(-max(d.y, 0.0) / 0.09) * pow(sa, 2.5) * 0.22 * ${f(sk.sunrise, 3)} * smoothstep(-0.03, 0.01, d.y); }
` : ''}${sk.meteors ? `        // meteors: one now and then, a short bright streak with a fading tail (never more than three in the sky)
        for (int k = 0; k < 3; k++) {
          float P = 2.6 + float(k) * 1.1, tt = time + float(k) * 1.7, e = floor(tt / P), life = (tt - e * P) / 0.75;
          float az = h1(e * 3.1 + float(k)) * 6.2832, el = 0.32 + h1(e * 5.7 + float(k)) * 0.5, ang = h1(e * 1.9 + float(k) * 7.0) * 6.2832;
          vec3 s0 = vec3(cos(el) * sin(az), sin(el), cos(el) * cos(az)), e1 = normalize(cross(s0, vec3(0.0, 1.0, 0.0))), e2 = cross(e1, s0), dir = e1 * cos(ang) + e2 * (sin(ang) * 0.5 - 0.5);
          dir = normalize(dir); vec3 head = normalize(s0 + dir * life * 0.22), tail = normalize(head - dir * 0.07);
          vec3 ab = head - tail; float t = clamp(dot(d - tail, ab) / dot(ab, ab), 0.0, 1.0); vec3 pc = tail + ab * t; float dd = length(d - pc);
          float on = step(0.0, life) * step(life, 1.0) * sin(clamp(life, 0.0, 1.0) * 3.1416);
          c += vec3(0.9, 0.95, 1.0) * exp(-dd * dd / 0.0000035) * t * t * on * 0.9 * ${f(sk.meteors, 3)} * up;
        }
` : ''}        gl_FragColor = vec4(ddSafe(c * stars * mix(1.0, up, 0.85)), 1.0);
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(2900, 48, 24), mat); m.position.set(ctx.bbox.cx, 0, ctx.bbox.cz); m.name = 'sw-sky'; m.renderOrder = -1.8; m.frustumCulled = false;
  ctx.root.add(m); ctx.noReflect.push(m); (ctx.layers.sky ||= []).push(m);
  return m;
}

// the aurora: curtains hung round the sky at az, rays standing in them, a crisp lower border, green to violet
export function aurora(ctx, S) {
  const A = S.P.sky.aurora; if (!A || !A.k) return null;
  const { cx, cz } = ctx.bbox, B = ctx.bbox, pos = [], uv = [], ae = [], idx = [], N = 110;
  const CUR = [[0, A.az - 1.0, 2.0, B.maxY + 160, 700, 2050], [1, A.az - 0.4, 1.4, B.maxY + 280, 620, 1850], [2, A.az + 0.3, 1.2, B.maxY + 120, 520, 2250]];
  if (A.wide) CUR.push([3, A.az + 1.6, 1.9, B.maxY + 220, 640, 2150], [4, A.az - 3.0, 1.8, B.maxY + 180, 580, 1950]); // (a great display: it fills the sky all round)
  for (const [c, a0, span, y0, hgt, rr] of CUR) {
    const b0 = pos.length / 3;
    for (let i = 0; i <= N; i++) { const t = i / N, a = a0 + span * t, fold = Math.sin(t * 9 + c * 2.1) * 0.04 + Math.sin(t * 23 + c) * 0.014, x = cx + Math.sin(a + fold) * rr, z = cz + Math.cos(a + fold) * rr, yy = y0 + Math.sin(t * 5 + c * 1.3) * 70; pos.push(x, yy, z, x, yy + hgt, z); uv.push(t * span * 9 + c * 3.7, 0, t * span * 9 + c * 3.7, 1); ae.push(t, t); }
    for (let i = 0; i < N; i++) { const a = b0 + i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aE', new THREE.Float32BufferAttribute(ae, 1)); g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    uniforms: { grain: { value: ctx.grain }, time: ctx.uTime }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide,
    vertexShader: 'attribute float aE; varying vec2 vUv; varying float vE; void main() { vUv = uv; vE = aE; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D grain; uniform float time; varying vec2 vUv; varying float vE;${SAFE}
      void main() {
        float u = vUv.x, v = vUv.y;
        float ray = texture2D(grain, vec2(u * 0.85 + time * 0.0026, 0.37)).g * 0.6 + texture2D(grain, vec2(u * 0.23 - time * 0.0015, 0.71)).g * 0.7;
        float band = smoothstep(${A.wide ? '0.22, 0.62' : '0.42, 0.78'}, texture2D(grain, vec2(u * 0.05 + time * 0.0009, 0.13)).g + 0.22 * sin(u * 1.2 + time * 0.06)); // (a great display: little dark between its curtains)
        float foot = 0.04 + 0.05 * texture2D(grain, vec2(u * 0.3, 0.9)).g;
        float a = smoothstep(foot - 0.015, foot + 0.01, v) * pow(1.0 - v, 1.8) * (${A.wide ? '0.32 + 0.68' : '0.15 + 0.85'} * smoothstep(0.62, 1.1, ray)) * band; // (rays standing in it: the curtain is light in sheets, not a wash)
        a += smoothstep(foot - 0.012, foot, v) * (1.0 - smoothstep(foot, foot + 0.05, v)) * band * 0.6; // the bright lower border
        a *= smoothstep(0.0, 0.16, vE) * (1.0 - smoothstep(0.84, 1.0, vE)); // (each curtain thins out at its ends)
        vec3 c = mix(vec3(0.2, 1.0, 0.6), vec3(0.4, 0.55, 1.0), smoothstep(0.12, 0.5, v)); c = mix(c, vec3(0.75, 0.3, 1.0), smoothstep(0.45, 0.95, v));
        gl_FragColor = vec4(ddSafe(c * a * ${f(0.5 * A.k, 3)}), 1.0);
      }`,
  });
  const m = new THREE.Mesh(g, mat); m.name = 'sw-aurora'; m.renderOrder = -1; m.frustumCulled = false;
  ctx.root.add(m); ctx.noReflect.push(m); (ctx.layers.sky ||= []).push(m);
  return m;
}

// the planet: a great ringed one low in the sky, banded, lit from the side (12-01's, placed and sized by the plan)
export function planet(ctx, S) {
  const P = S.P.sky.planet; if (!P) return null;
  const B = ctx.bbox, dir = new THREE.Vector3(...P.dir).normalize(), g = new THREE.PlaneGeometry(P.size, P.size);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false,
    vertexShader: 'varying vec2 vU; void main() { vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vU;${SAFE}
      void main() {
        float R = 0.46, d = length(vU); vec3 col = vec3(0.0); float a = 0.0;
        vec2 q = vec2(vU.x * 0.94 + vU.y * 0.34, -vU.x * 0.34 + vU.y * 0.94);
        float fw = fwidth(d) * 1.2, body = 1.0 - smoothstep(R - fw, R + fw, d);
        if (body > 0.0) {
          vec3 n = vec3(vU / R, sqrt(max(0.0, 1.0 - d * d / (R * R))));
          float lat = -n.x * 0.34 + n.y * 0.94, band = 0.5 + 0.5 * sin(lat * 17.0 + sin(lat * 41.0) * 0.8), storm = exp(-pow((lat - 0.32) * 9.0, 2.0)) * exp(-pow((n.x * 0.94 + n.y * 0.34 - 0.2) * 5.0, 2.0)), lit = smoothstep(-0.25, 0.85, dot(n, normalize(vec3(0.72, 0.34, 0.5))));
          col = mix(vec3(0.42, 0.2, 0.62), vec3(0.95, 0.66, 0.82), band) * (0.06 + 1.0 * lit) * ${f(P.k, 3)} + vec3(0.9, 0.55, 0.5) * storm * lit * 0.35 + vec3(0.3, 0.9, 0.8) * pow(1.0 - n.z, 3.0) * 0.45;
          a = body;
        }
        float rr = length(vec2(q.x, q.y * 4.6)), ring = smoothstep(0.58, 0.62, rr) * (1.0 - smoothstep(0.93, 0.97, rr)) * (0.45 + 0.55 * step(0.1, fract(rr * 9.0)) * (0.6 + 0.4 * sin(rr * 90.0)));
        float front = step(q.y, 0.0), show = ring * (front + (1.0 - front) * (1.0 - body));
        float shadow = body > 0.0 ? 1.0 : (q.y > 0.0 && abs(q.x) < R * 0.9 ? 0.45 : 1.0);
        col = mix(col, vec3(0.85, 0.8, 1.0) * shadow, show * 0.85); a = max(a, show * 0.8);
        a += exp(-max(0.0, d - R) * 9.0) * 0.16 * (1.0 - body) * (1.0 - smoothstep(0.75, 1.0, d)); col += vec3(0.5, 0.45, 0.9) * (1.0 - body) * (1.0 - show) * 0.6;
        gl_FragColor = vec4(ddSafe(col), clamp(a, 0.0, 1.0));
        #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Mesh(g, mat); mesh.position.set(B.cx, B.maxY, B.cz).addScaledVector(dir, 2350); mesh.lookAt(B.cx, B.maxY + 40, B.cz); mesh.name = 'sky-planet'; mesh.renderOrder = -1.5; mesh.frustumCulled = false;
  ctx.root.add(mesh); ctx.noReflect.push(mesh);
  return mesh;
}
// moons: [[dir x, y, z, size (m at 2300 m), phase (-1..1: where the lit limb is)]]
export function moons(ctx, S) {
  const list = S.P.sky.moons || []; if (!list.length) return null;
  const B = ctx.bbox, out = [];
  list.forEach(([x, y, z, size, ph], k) => {
    const dir = new THREE.Vector3(x, y, z).normalize(), g = new THREE.PlaneGeometry(size * 2.4, size * 2.4);
    const mat = new THREE.ShaderMaterial({ uniforms: { grain: { value: ctx.grain } }, transparent: true, depthWrite: false, fog: false,
      vertexShader: 'varying vec2 vU; void main() { vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D grain; varying vec2 vU;${SAFE}
        void main() {
          float R = 0.42, d = length(vU), fw = fwidth(d) * 1.2, body = 1.0 - smoothstep(R - fw, R + fw, d);
          vec3 n = vec3(vU / R, sqrt(max(0.0, 1.0 - min(d * d / (R * R), 1.0))));
          float lit = smoothstep(-0.08, 0.12, dot(n, normalize(vec3(${f(ph)}, 0.25, ${f(Math.sqrt(Math.max(0.05, 1 - ph * ph)))}))));
          float mar = texture2D(grain, vU * 0.22 + ${f(k * 0.37)}).g, crat = texture2D(grain, vU * 0.9 + ${f(k * 0.71)}).g;
          vec3 c = vec3(0.86, 0.86, 0.95) * (0.62 + 0.38 * smoothstep(0.35, 0.65, mar)) * (0.9 + 0.1 * crat) * (0.03 + lit);
          float glow = exp(-max(0.0, d - R) * 14.0) * 0.12 * (1.0 - body);
          gl_FragColor = vec4(ddSafe(c * body + vec3(0.5, 0.55, 0.8) * glow), clamp(body + glow, 0.0, 1.0));
          #include <colorspace_fragment>
        }` });
    const m = new THREE.Mesh(g, mat); m.position.set(B.cx, B.maxY, B.cz).addScaledVector(dir, 2300); m.lookAt(B.cx, B.maxY, B.cz); m.name = 'sw-moon'; m.renderOrder = -1.6; m.frustumCulled = false;
    ctx.root.add(m); ctx.noReflect.push(m); out.push(m);
  });
  return out;
}

// ---------------------------------------------------------------- the deck's underside (starwaymarks.js builds it)
// attributes: aU (metres along the road, metres across the part), aPart (0 fascia, 1 concrete wing, 2 steel web, 3 the
// box's bottom flange, 4 the catwalk's grating, 5 a nacelle's body), aL (the baked light: sky and lamps)
export function hullMaterial(ctx, S, { keel = new THREE.Color('#ffd2a0') } = {}) {
  const hi = S.hi, conc = hi ? photoSet('concrete_wall_003', { tier: 2 }) : null;
  const mat = new THREE.ShaderMaterial({
    uniforms: Object.assign(fogU(), { grain: { value: ctx.grain }, uPhoto: { value: conc ? conc.diff : null }, uPon: conc ? conc.on : { value: 0 }, uMean: conc ? conc.mean : { value: new THREE.Vector3(0.3, 0.3, 0.3) } }, flashU(ctx)), fog: true,
    vertexShader: `attribute vec2 aU; attribute float aPart; attribute vec3 aL; varying vec2 vU; varying float vPart; varying vec3 vL; varying vec3 vN; varying vec3 vW;
      #include <fog_pars_vertex>
      void main() { vU = aU; vPart = aPart; vL = aL; vN = normal; vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D grain; uniform sampler2D uPhoto; uniform float uPon; uniform vec3 uMean; varying vec2 vU; varying float vPart; varying vec3 vL; varying vec3 vN; varying vec3 vW;${SAFE}${FILTER_GLSL}${FLASH_GLSL}
      #include <fog_pars_fragment>
      void main() {
        float s = vU.x, l = vU.y, part = floor(vPart + 0.5), dist = length(vW - cameraPosition);
        float fs = fwidth(s), fl = fwidth(l), detail = 1.0 - smoothstep(0.06, 0.25, fs);
        float n1 = texture2D(grain, vec2(s * 0.031, l * 0.21)).g, n2 = texture2D(grain, vec2(s * 0.27, l * 0.9)).g;
        vec3 steel = mix(vec3(0.16, 0.17, 0.25), vec3(0.21, 0.22, 0.31), n1), c = steel;
        if (part < 0.5) { // the fascia: the deck's edge beam, a drip groove under it
          c = vec3(0.13, 0.13, 0.2) * (0.85 + 0.3 * n1) * (1.0 - 0.4 * ddSpan(l, 0.62, 0.7, fl));
        } else if (part < 1.5) { // the wings' concrete, formwork joints, drips from the edge
          vec3 cc = vec3(0.24, 0.24, 0.29) * (0.8 + 0.4 * n1);
${hi ? `          cc = mix(cc, cc * texture2D(uPhoto, vec2(s, l) * 0.22).rgb / max(uMean, vec3(0.05)), uPon * detail * 0.8);
` : ''}          cc *= 1.0 - 0.3 * ddPulse(s / 2.4, 0.0, 0.025, fs / 2.4) * detail;
          cc *= 1.0 - 0.35 * smoothstep(0.55, 0.85, texture2D(grain, vec2(s * 0.09, l * 0.03)).g) * (1.0 - smoothstep(0.0, 1.5, l));
          c = cc;
        } else if (part < 2.5) { // the box's webs: stiffeners every 2.5 m, one along the middle, grime run down from the wings
          float st = ddPulse(s / 2.5, 0.0, 0.05, fs / 2.5), mid = ddSpan(l, 0.95, 1.05, fl);
          c *= 1.0 - (0.35 * st + 0.25 * mid) * detail - 0.12 * (st + mid) * (1.0 - detail);
          c *= 1.0 - 0.32 * smoothstep(0.45, 0.8, texture2D(grain, vec2(s * 0.11, l * 0.025)).g);
        } else if (part < 3.5) { // the bottom flange: ribs along it, diaphragms across every 4 m, splices every 24 m
          float rib = ddPulse(l / 0.6, 0.0, 0.18, fl / 0.6), dia = ddPulse(s / 4.0, 0.0, 0.04, fs / 4.0), spl = ddPulse(s / 24.0, 0.0, 0.03, fs / 24.0);
          float bolt = ddPulse(s / 0.25, 0.4, 0.6, fs / 0.25) * ddPulse(l / 0.25, 0.4, 0.6, fl / 0.25) * spl;
          c *= 1.0 - (0.22 * rib + 0.3 * dia) * detail - 0.11 * (1.0 - detail) - 0.08 * spl;
          c += vec3(0.08) * bolt * detail;
          c *= 0.85 + 0.3 * n2;
        } else if (part < 4.5) { // the catwalk's grating: dark bars, the light through it
          c = vec3(0.08, 0.08, 0.11) * (1.0 + 0.6 * ddPulse(s / 1.0, 0.0, 0.08, fs) * detail);
        } else { // a nacelle's skin: panel lines, darker toward the emitter
          c = vec3(0.19, 0.2, 0.28) * (0.85 + 0.3 * n1) * (1.0 - 0.3 * ddPulse(s / 1.5, 0.0, 0.05, fs / 1.5) * detail);
        }
        vec3 col = c * (vL * 1.3 + 0.04);
        // the keel lamps every 12 m on the catwalk: a pool on the flange and the catwalk, a wash up the webs
        float ks = fract(s / 12.0 + 0.5) - 0.5, pool = exp(-ks * ks * 144.0 / 10.0);
        float pk = part > 2.5 && part < 4.5 ? 1.0 : part > 1.5 && part < 2.5 ? 0.45 * (1.0 - smoothstep(0.4, 2.0, l)) : 0.0;
        col += c * ${g3(keel)} * pool * pk * 2.4;
        // the storm's own light from far below, and its flashes, on whatever looks down
        float down = max(-vN.y, 0.0);
        col += c * vec3(0.12, 0.1, 0.25) * down + c * ${g3(flashC(S))} * swFlash(vW, 2.4) * down * 1.6;
        gl_FragColor = vec4(ddSafe(col), 1.0);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
  });
  mat.name = 'sw-hull';
  return mat;
}

// what stands (stamped kit): its baked colour, plus the storm's flashes on what looks down, and the fog (air: the far
// skyways', turning into the sky's own colour behind them far off, not into the fog's darker one, and fading out far off
// and at their ends: swFade)
export function kitMaterial(ctx, { air = false } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: Object.assign(fogU(), flashU(ctx)), fog: true, transparent: air, forceSinglePass: true,
    vertexShader: `attribute vec3 color; attribute float aNy; varying vec3 vC; varying float vNy; varying vec3 vW;${air ? ' attribute float aMelt; varying float vMelt;' : ''}
      #include <fog_pars_vertex>
      void main() { vC = color; vNy = aNy;${air ? ' vMelt = aMelt;' : ''} vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `varying vec3 vC; varying float vNy; varying vec3 vW;${air ? ' varying float vMelt;' : ''}${SAFE}${FLASH_GLSL}
      #include <fog_pars_fragment>
      ${air ? SKY_GLSL(ctx) : ''}
      void main() { vec3 c = vC + vC * ${g3(flashC(ctx.sw))} * swFlash(vW, 2.2) * max(-vNy, 0.0) * 1.4 + vec3(0.02, 0.02, 0.05) * swFlash(vW, 2.2) * max(-vNy, 0.0);
        gl_FragColor = vec4(ddSafe(c), 1.0);
        ${air ? 'float al = swFade(vW, vMelt); if (al < 0.01) discard; gl_FragColor = vec4(swAerial(gl_FragColor.rgb, normalize(vW - cameraPosition), SW_FDA * 1.25), al);' : '#include <fog_fragment>'}
        #include <colorspace_fragment>
      }`,
  });
}
