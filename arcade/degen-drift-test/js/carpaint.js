
import * as THREE from '../vendor/three/three.module.min.js?v=1.5.2-t1';
import { sweep } from './sweep.js?v=1.5.2-t1';
import { SAFE } from './glsafe.js?v=1.5.2-t1';
export const SHARED = {
sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color(1, 1, 1) }, sunRef: { value: 1 }, sunOn: { value: 1 },
coatK: { value: 1 }, roughK: { value: 0 },
};
const TUNBAND = sweep('tunnels');
export const BAND = { uBandO: { value: new THREE.Vector4(0, 0, 0, 0) }, uBandT: { value: new THREE.Vector3(0, 0, 1) }, uBandC: { value: new THREE.Color(1, 0.92, 0.79) } };
const lumOf = (c) => 0.3 * c.r + 0.55 * c.g + 0.15 * c.b;
export function setWorldLight(sun, pal, look) {
SHARED.sunDir.value.copy(sun).normalize();
const k = Math.max(0.3, Math.min(1.2, (look.sunK ?? 1.25) / 1.25));
SHARED.sunCol.value.copy(pal.sunCore).multiplyScalar(k);
const disc = new THREE.Color(1.0, 0.24, 0.42).lerp(pal.sunCore, 0.5).multiplyScalar(1.45 * 0.6);
SHARED.sunRef.value = Math.max(0.05, lumOf(disc));
SHARED.sunOn.value = look.sky && look.sky.disc === 0 ? 0 : 1;
}
export function carUniforms() {
return {
envMap: { value: null }, envBias: { value: 0 }, tint: { value: new THREE.Color(1, 1, 1) },
groundK: { value: 0 }, carPos: { value: new THREE.Vector3() }, carDir: { value: new THREE.Vector2(0, 1) },
poolCol: { value: new THREE.Color(0.2, 0.22, 0.27) }, glowCol: { value: new THREE.Color(0, 0, 0) },
uHurt: { value: new THREE.Vector4(0, 0, 0, 0) }, uHurtB: { value: new THREE.Vector2() }, uEnds: { value: new THREE.Vector4(0.8, 1.9, 0.8, -1.9) },
};
}
const TRUE = sweep('truepaint'), SCARS = sweep('scars');
const SCAR_GLSL = `uniform vec2 uHurtB; varying float vHurt;
float sh1(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float sn1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(sh1(i), sh1(i + vec2(1.0, 0.0)), f.x), mix(sh1(i + vec2(0.0, 1.0)), sh1(i + 1.0), f.x), f.y); }
`;
const SCAR_MAIN = `  if (vHurt + uHurtB.y > 0.02 && vCoat.x > 0.01) {
    vec3 on = normalize(cross(dFdx(vObj), dFdy(vObj)) + 1e-9); float top = smoothstep(0.55, 0.9, abs(on.y));
    vec2 q = abs(on.y) > 0.75 ? vObj.zx + 7.0 : vec2(vObj.z + vObj.x + 11.0, vObj.y + 3.0); // along the car, and across that
    float blot = sn1(q * vec2(2.6, 5.0)), run = sn1(vec2(q.x * 1.7 + 3.0, q.y * 44.0 + blot * 2.0)), g = run * 0.4 + blot * 0.36 + sn1(q * vec2(7.0, 19.0)) * 0.24;
    float h = (vHurt + uHurtB.y * 0.36) * (1.0 - 0.45 * smoothstep(0.62, 1.05, vObj.y)) * (1.0 - 0.45 * top), cutAt = 0.9 - 0.42 * h;
    if (groundK > 0.0) { float fine = sn1(vec2(q.x * 9.0, q.y * 120.0)); g += (fine - 0.5) * 0.16; d = mix(d, lamp * 0.2, smoothstep(0.8, 0.92, fine) * smoothstep(0.25, 0.7, h) * 0.6); }
    float bare = smoothstep(0.0, 0.05, g - cutAt), deep = smoothstep(0.1, 0.17, g - cutAt) * smoothstep(0.35, 0.6, h);
    d *= 1.0 - 0.6 * smoothstep(-0.09, 0.0, g - cutAt); d = mix(d, lamp * vec3(0.085, 0.087, 0.095), bare); d = mix(d, lamp * 0.11 + rb * 0.55, deep); scuff = max(bare, deep);
  }
`;
const VS = `
varying vec3 vW; varying vec3 vN; varying vec3 vV; varying vec3 vVN; varying vec3 vCol; varying vec2 vCoat; varying vec3 vObj; varying float vA;
#ifdef USE_COAT
attribute vec2 coat;
#endif
#ifdef SPUN
varying vec2 vSpin; varying vec3 vAlong;
#endif
#ifdef SCARS
uniform vec4 uHurt; uniform vec2 uHurtB; uniform vec4 uEnds; varying float vHurt;
#endif
#include <fog_pars_vertex>
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vW = wp.xyz;
  vN = mat3(modelMatrix) * normal; // the car's parts have no scale but a mirror (the wheels): the plain matrix is right
  vec4 mvPosition = viewMatrix * wp;
  vV = -mvPosition.xyz;
  vVN = normalMatrix * normal;
#if defined(USE_COLOR_ALPHA)
  vCol = color.rgb; vA = color.a;
#elif defined(USE_COLOR)
  vCol = color; vA = 1.0;
#else
  vA = 1.0;
  vCol = vec3(1.0);
#endif
#ifdef USE_COAT
  vCoat = coat;
#else
  vCoat = vec2(1.0, 0.0);
#endif
  vObj = position;
#ifdef SCARS
  { vec4 dx = position.x - vec4(uEnds.x, -uEnds.x, uEnds.z, -uEnds.z), dz = position.z - uEnds.yyww; float e = position.z - uEnds.y - 0.4; // (setDamage's own weights)
    vHurt = min(1.0, dot(uHurt, exp(-(dx * dx + dz * dz) / 0.35)) + uHurtB.x * exp(-(position.x * position.x + e * e) / 0.35)); }
#endif
#ifdef SPUN
  vSpin = uv; vAlong = mat3(modelMatrix) * vec3(0.0, -position.z, position.y);
#endif
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const FS = `
uniform samplerCube envMap; uniform float envBias;
uniform vec3 base; uniform vec3 tint; uniform float rough0;
uniform vec3 sunDir; uniform vec3 sunCol; uniform float sunRef; uniform float sunOn;
uniform float coatK; uniform float roughK;
uniform float groundK; uniform vec3 carPos; uniform vec2 carDir; uniform vec3 poolCol; uniform vec3 glowCol;
varying vec3 vW; varying vec3 vN; varying vec3 vV; varying vec3 vVN; varying vec3 vCol; varying vec2 vCoat; varying vec3 vObj; varying float vA;
#ifdef SPUN
uniform sampler2D spun; uniform float arc; uniform sampler2D cap; uniform float capK; varying vec2 vSpin; varying vec3 vAlong;
#endif
#include <fog_pars_fragment>
${SAFE}
#ifdef SCARS
${SCAR_GLSL}
#endif
#ifdef TRUEPAINT
uniform float trueK;
#endif
#ifdef TUNBAND
uniform vec4 uBandO; uniform vec3 uBandT; uniform vec3 uBandC;
#endif
float lum(vec3 c) { return dot(c, vec3(0.3, 0.55, 0.15)); } // the matcap's own weights
// the world along a ray, blurred by lod (in steps of the course map's 256 px faces; the live map is 128, envBias 1).
// The lookup keeps the GPU's own mip choice and adds the blur to it, so a small or curved patch never sparkles.
vec3 envAt(vec3 R, float lod) { return ddSafe(textureCube(envMap, R, max(lod - envBias, 0.0)).rgb); } // 11-26 (4): never a NaN or infinity out of a half-float face
// the matcap's painted sunset by the reflected ray's height (textures.js matcap() env), for the metal flake's share
vec3 matEnv(float ry) {
  if (ry > 0.18) return mix(vec3(0.32, 0.16, 0.55), vec3(0.08, 0.05, 0.22), min(1.0, (ry - 0.18) / 0.8));
  if (ry > -0.05) return mix(vec3(1.0, 0.62, 0.3), vec3(0.95, 0.3, 0.5), (ry + 0.05) / 0.23);
  return mix(vec3(0.18, 0.08, 0.12), vec3(0.03, 0.02, 0.04), min(1.0, (-ry - 0.05) / 0.5));
}
// the low sun on a glossy surface: a crisp spot, wider and dimmer as the surface roughens; only where the cube map
// sees the sun's disc (a wall or a ridge in the way hides it)
vec3 sunGlint(vec3 R, float rough) {
  float s = max(dot(R, sunDir), 0.0);
  if (sunOn < 0.5 || s < 0.9) return vec3(0.0);
  float sr = sqrt(rough);
  float g = pow(s, mix(1400.0, 60.0, sr)) * mix(5.0, 0.5, sr) + pow(s, mix(90.0, 12.0, sr)) * 0.12;
  float vis = smoothstep(0.25, 0.65, lum(ddSafe(textureLod(envMap, sunDir, max(2.0 - envBias, 0.0)).rgb)) / sunRef);
  return sunCol * g * vis;
}
float schlick(float c, float f0) { return f0 + (1.0 - f0) * pow(1.0 - c, 5.0); }
// the world along R as the car shows it. The world is lit for the screen (baked, about 0 to 1) while the car is lit
// like a showroom, so the reflection is lifted; and its small lights (a lamp, a neon tube, a lit window, the sun's
// disc: brighter than the blur around them) far more, so they ride bright over the paint while a wide bright field
// (snow, a sunset sky) does not wash the car out. b: the same ray, blurred.
vec3 hot(vec3 r, vec3 b) { return r * 1.6 + max(r - b * 1.1, 0.0) * 3.0; }
vec3 world(vec3 R, float lod) { return hot(envAt(R, lod), envAt(R, lod + 3.5)); }

void main() {
  float face = 1.0;
#ifdef DOUBLE_SIDED
  face = gl_FrontFacing ? 1.0 : -1.0;
#endif
  vec3 N = normalize(vN) * face;
  vec3 V = normalize(cameraPosition - vW);
  float NdV = clamp(dot(N, V), 0.0, 1.0);
  vec3 R = reflect(-V, N);
  // the matcap's coordinates (MeshMatcapMaterial's view-corrected mapping), so the diffuse light lands where it did
  vec3 vn = normalize(vVN) * face, vd = normalize(vV);
  vec3 ax = normalize(vec3(vd.z, 0.0, -vd.x)), ay = cross(vd, ax);
  vec2 m = vec2(dot(ax, vn), dot(ay, vn)) * 0.99;
  float mz = sqrt(max(0.0, 1.0 - dot(m, m)));
  float lam = max(0.0, m.x * -0.35 + m.y * 0.6 + mz * 0.7) * 0.75 + 0.25;
  float rough = clamp(rough0 + roughK + vCoat.y, 0.0, 1.0);
  // 11-26 (Evrtek: "a lot of jagged lines in the cars"): geometric specular anti-aliasing (after Kaplanyan 2016, and
  // Tokuyoshi and Kaplanyan 2019). Where the normal turns fast across a pixel (small curved parts, mirrors, arches, the
  // ends of the smoothing) the finish is treated as that much rougher, so its mirror and the sun's spot blur instead of
  // stair-stepping and sparkling as the car moves; and there the clear coat's mirror eases off (edgeK)
  vec3 dnx = dFdx(N), dny = dFdy(N);
  float saa = min(0.5 * (dot(dnx, dnx) + dot(dny, dny)), 0.2);
  rough = sqrt(min(1.0, rough * rough + saa));
  float edgeK = 1.0 - 0.5 * smoothstep(0.01, 0.2, saa);
  float lod = rough * 7.0, alpha = 1.0;
  vec3 col;
#if defined(KIND_PAINT)
  float mxb = max(max(base.r, base.g), max(base.b, 1e-3));
  vec3 hue = base / mxb;
  // the metal in the base coat takes the paint's hue: its brightness half the matcap's sunset, half the world's own
  vec3 rb = envAt(R, lod + 3.5);
  float lumM = mix(lum(matEnv(2.0 * mz * m.y)), lum(rb) * 3.0, 0.6);
  // flake: tiny facets (5 mm cells), seen only while a cell is about a pixel or two on the screen (the garage's
  // distance); nearer they would be polka dots and further off they would crawl, so there it is their average
  vec3 fc = vObj * 190.0;
  float h = fract(sin(dot(floor(fc), vec3(12.9898, 78.233, 37.719))) * 43758.5453), fw = length(fwidth(fc));
  float flake = mix(0.0245, step(0.93, h) * 0.35, smoothstep(0.3, 0.6, fw) * (1.0 - smoothstep(0.9, 1.6, fw)));
#ifdef TRUEPAINT
  vec3 d = base * (0.5 + 1.1 * lam) + hue * mxb * (lumM * 1.6 + flake) * (0.6 + 0.4 * mz);
  if (trueK > 0.5) { float mm = max(d.r, max(d.g, d.b)), hi = mix(1.0, 0.86, smoothstep(0.3, 0.7, min(base.r, min(base.g, base.b)))) - 0.6; if (mm > 0.6) d *= (0.6 + hi * (1.0 - exp((0.6 - mm) / hi))) / mm; } else d = min(d, vec3(1.0));
  d = d * vCol * tint;
#else
  vec3 d = min(base * (0.5 + 1.1 * lam) + hue * mxb * (lumM * 1.6 + flake) * (0.6 + 0.4 * mz), vec3(1.0)) * vCol * tint;
#endif
#ifdef SCARS
  float scuff = 0.0; vec3 lamp = (0.5 + 1.1 * lam) * tint;
${SCAR_MAIN}
#endif
  vec3 r = hot(envAt(R, lod), rb);
  // high tier: the road under the car, with its own underglow and headlight pool on it (carmesh.js poolMaterial shapes)
  if (groundK > 0.0 && R.y < -0.03) {
    vec3 P = vW + R * max((carPos.y + 0.03 - vW.y) / R.y, 0.0);
    vec2 g = P.xz - carPos.xz, L = vec2(dot(g, vec2(carDir.y, -carDir.x)), dot(g, carDir));
    vec2 q1 = L / vec2(1.3, 2.6), q2 = (L - vec2(0.0, 12.0)) / vec2(2.5, 9.0);
    float d1 = dot(q1, q1), d2 = dot(q2, q2);
    vec3 pools = glowCol * exp(-d1 * 3.0) * (1.0 - smoothstep(0.7, 1.0, d1)) + poolCol * exp(-d2 * 3.0) * (1.0 - smoothstep(0.7, 1.0, d2));
    r += pools * groundK * smoothstep(-0.03, -0.2, R.y);
  }
  // a show car's coat: past a real one's 4% face-on, and short of a full mirror at the silhouette (the body's flat
  // facets there would ring the car in a bright outline)
  float F = clamp((0.08 + 0.72 * pow(1.0 - NdV, 4.0)) * coatK * vCoat.x * edgeK, 0.0, 1.0);
#ifdef SCARS
  F *= 1.0 - 0.9 * scuff;
#endif
  // the coat's own colour over the paint's: the paint dims only part of the way under a strong reflection, so a car
  // keeps its colour against a dark night
  col = d * (1.0 - 0.75 * F) + r * F + sunGlint(R, rough) * coatK * vCoat.x * edgeK;
#ifdef TUNBAND
  if (uBandO.w > 0.0) col += (d + 0.05) * uBandC * (uBandO.w * (1.0 - smoothstep(2.5, 4.4, abs(dot(vW - uBandO.xyz, uBandT)))) * (0.1 + 0.9 * max(N.y, 0.0)));
#endif
#elif defined(KIND_GLASS)
  // the dark tint, the cabin's grey a little lifted behind it (never a black hole), then mostly reflection
  vec3 d = (base * 0.55 + vec3(0.03, 0.03, 0.04)) * lam * tint;
  float F = clamp((0.1 + 0.75 * pow(1.0 - NdV, 4.0)) * coatK * edgeK, 0.0, 1.0);
  // 11-28 (9): seen through. The tint hides vA of what is behind it, what it mirrors hides F more; the reflection itself is
  // never thinned by the tint (a clear lamp lens shows its whole highlight)
  alpha = vA + (1.0 - vA) * F;
  col = (d * vA * (1.0 - 0.7 * F) + world(R, lod) * F + sunGlint(R, rough) * coatK * edgeK) / max(alpha, 0.02);
#elif defined(KIND_TRIM)
  // chrome where the shade says metal (0.95), gloss black where it is dark (0.11), slats and seams between
  float metal = smoothstep(0.3, 0.9, max(vCol.r, max(vCol.g, vCol.b)));
  vec3 r = world(R, lod);
  vec3 dif = base * 0.25 * lam * vCol * tint;
  float F = schlick(NdV, 0.04);
  vec3 black = dif * (1.0 - F) + mix(vec3(lum(r)) * vec3(0.75, 0.8, 0.95), r, 0.4) * F;
  vec3 chrome = dif + r * vCol;
  col = mix(black, chrome, metal) + sunGlint(R, rough) * mix(0.5, 1.0, metal);
#elif defined(KIND_RIM)
#ifdef SPUN
  // 12-22 (the sweep, wheelblur): the spokes smeared round the hub over the arc (turns) the wheel makes while the shutter is open; what they
  // mirror is smeared with them, so the shine stands still in a soft fan while they fly round
  vec4 sp = vec4(0.0); float sl = max(0.0, log2(max(arc * 256.0 / 9.0, 1.0)) - 0.4);
  for (int k = 0; k < 9; k++) sp += textureLod(spun, vec2(vSpin.x + (float(k) - 4.0) / 9.0 * arc, vSpin.y), sl);
  alpha = min(1.0, sp.a / 9.0); if (alpha < 0.01) discard; vec3 sC = sp.rgb / max(sp.a, 1e-3) * 1.4, al = normalize(vAlong);
  vec3 r = (world(reflect(-V, normalize(N + al * 0.4)), 3.4) + world(reflect(-V, normalize(N - al * 0.4)), 3.4)) * 0.5, metalCol = base / max(max(base.r, base.g), max(base.b, 1e-3));
  col = capK > 0.5 ? (texture2D(cap, normalize(vVN + 0.0001).xy * 0.35 + 0.5).rgb + texture2D(cap, vec2(0.5, 0.62)).rgb) * 0.5 * sC * tint : base * 0.25 * lam * sC * tint + r * metalCol * sC;
#else
  vec3 r = world(R, lod);
  vec3 metalCol = base / max(max(base.r, base.g), max(base.b, 1e-3));
  col = base * 0.25 * lam * vCol * tint + r * metalCol * vCol + sunGlint(R, rough) * vCol;
#endif
#elif defined(KIND_MATTE)
  // 12-26 (ruling 86, the garage's parts): cloth, leather, moulded plastic: its own colour in the light, a soft sheen at its edges
  float ms = pow(1.0 - NdV, 3.0) * (1.0 - 0.6 * rough0);
  col = base * (0.2 + 0.95 * lam) * vCol * tint + envAt(R, 5.5) * (0.03 + 0.3 * ms) + sunGlint(R, 0.8) * 0.05;
#else // rubber
  float fres = 0.12 + 0.88 * pow(1.0 - mz, 3.0);
  col = base * 0.06 * lam * tint + envAt(R, 5.0) * 0.18 * (0.6 + 0.4 * fres) + sunGlint(R, 0.8) * 0.1;
#endif
  gl_FragColor = vec4(ddSafe(col), alpha); // 11-26 (4): the guard (glsafe.js)
  #include <fog_fragment>
  #include <colorspace_fragment>
}`;
export function finish(kind, car, o = {}) {
const u = THREE.UniformsUtils.clone(THREE.UniformsLib.fog);
Object.assign(u, SHARED, car, { base: { value: new THREE.Color(o.base || '#ffffff') }, rough0: { value: o.rough ?? 0.05 } });
const defines = { ['KIND_' + kind.toUpperCase()]: 1 };
if (o.coatAttr) defines.USE_COAT = 1;
if (TRUE && kind === 'paint') { defines.TRUEPAINT = 1; u.trueK = { value: 0 }; }
if (SCARS && o.scar) defines.SCARS = 1;
if (TUNBAND && kind === 'paint') { defines.TUNBAND = 1; Object.assign(u, BAND); }
if (o.spun) { defines.SPUN = 1; Object.assign(u, o.spun); }
const m = new THREE.ShaderMaterial({
uniforms: u, defines, vertexShader: VS, fragmentShader: FS, fog: true,
vertexColors: !!o.vertexColors, side: o.side ?? THREE.FrontSide,
transparent: !!o.transparent, polygonOffset: !!o.polygonOffset, polygonOffsetFactor: o.polygonOffsetFactor || 0, polygonOffsetUnits: o.polygonOffsetUnits || 0,
});
return m;
}

