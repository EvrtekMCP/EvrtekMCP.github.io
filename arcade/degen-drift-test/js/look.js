
import * as THREE from '../vendor/three/three.module.min.js?v=1.4.2-smooth1';
const lin = (hex) => new THREE.Color(hex);
const BASE = {
zenith: '#130a33', sky: '#3b1a66', horizonAway: '#c03c7c', horizonSun: '#ff8a3c', sunCore: '#fff1b8',
fog: '#5a2a6a', fogSun: '#ff7f45',
skyAmb: '#5c4a9a', groundAmb: '#2a1a2a', sunLight: '#ff9a5c',
asphalt: '#4a4658', line: '#f4e8dc', concrete: '#8c8496', rail: '#b8c0d0',
grass: '#22403c', rock: '#5a4a62', sand: '#7a5e66', seaDeep: '#0d0726',
sodium: '#ffae52', led: '#8ff0ff', neonPink: '#ff3fa4', neonCyan: '#36f2ff',
zone: '#36f2ff', sweet: '#ff3fa4',
};
export const PAL = Object.fromEntries(Object.entries(BASE).map(([k, v]) => [k, lin(v)]));
let SUN = new THREE.Vector3(-0.62, 0.105, -0.78).normalize();
let K = { sun: 1.25, amb: 0.62 };
let FULL = false;
export function setDetail(full) { FULL = !!full; }
export function detailFull() { return FULL; }
export function sunDir() { return SUN; }
const v3 = (c) => `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`;
let EPOCH = 0;
const baseKey = THREE.Material.prototype.customProgramCacheKey;
THREE.Material.prototype.customProgramCacheKey = function () { return baseKey.call(this) + (this.fog ? '|fog' + EPOCH : ''); };
export function refog(scene, ...not) { for (const o of scene.children) if (!not.includes(o)) o.traverse((x) => { for (const m of [].concat(x.material || [])) { if (m.fog) m.dispose(); m.needsUpdate = true; } }); }
export function setLook(look = {}) {
for (const [k, v] of Object.entries(BASE)) PAL[k].set((look.pal && look.pal[k]) || v);
K = { sun: look.sunK ?? 1.25, amb: look.ambK ?? 0.62 };
EPOCH++;
installFog(look.sun || [-0.62, 0.105, -0.78]);
}
export function installFog(sun = [-0.62, 0.105, -0.78]) {
SUN = new THREE.Vector3().fromArray(sun).normalize();
const C = THREE.ShaderChunk;
C.fog_pars_vertex = `#ifdef USE_FOG
varying float vFogDepth; varying vec3 vFogDir;
#endif`;
C.fog_vertex = `#ifdef USE_FOG
vFogDepth = - mvPosition.z; vFogDir = (vec4(mvPosition.xyz, 0.0) * viewMatrix).xyz;
#endif`;
C.fog_pars_fragment = `#ifdef USE_FOG
uniform vec3 fogColor; varying float vFogDepth; varying vec3 vFogDir;
const vec3 FOG_SUN_DIR = vec3(${SUN.x.toFixed(4)}, ${SUN.y.toFixed(4)}, ${SUN.z.toFixed(4)});
const vec3 FOG_SUN = ${v3(PAL.fogSun)};
#ifdef FOG_EXP2
uniform float fogDensity;
#else
uniform float fogNear; uniform float fogFar;
#endif
#endif`;
C.fog_fragment = `#ifdef USE_FOG
#ifdef FOG_EXP2
float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
#else
float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
#endif
vec3 fdir = normalize(vFogDir);
float fsun = pow(max(dot(fdir, FOG_SUN_DIR), 0.0), 3.0);
vec3 fcol = mix(fogColor, FOG_SUN, fsun * 0.9);
gl_FragColor.rgb = mix( gl_FragColor.rgb, fcol, fogFactor );
#endif`;
}
export function lampGrid(list, cell = 32) {
const grid = new Map();
for (const L of list) {
const r = Math.ceil(L.range / cell);
const cx = Math.floor(L.x / cell), cz = Math.floor(L.z / cell);
for (let i = -r; i <= r; i++) for (let k = -r; k <= r; k++) { const key = (cx + i) * 73856093 ^ (cz + k) * 19349663; if (!grid.has(key)) grid.set(key, []); grid.get(key).push(L); }
}
return { list, grid, cell };
}
const _a = [0, 0, 0];
export function lampsAt(lamps, x, y, z, nx = 0, ny = 1, nz = 0, out = _a) {
out[0] = out[1] = out[2] = 0;
if (!lamps) return out;
const key = Math.floor(x / lamps.cell) * 73856093 ^ Math.floor(z / lamps.cell) * 19349663;
const near = lamps.grid.get(key);
if (!near) return out;
for (const L of near) {
const dx = L.x - x, dy = L.y - y, dz = L.z - z, d2 = dx * dx + dy * dy + dz * dz, R2 = L.range * L.range;
if (d2 >= R2) continue;
const d = Math.sqrt(d2) || 1;
const facing = Math.max(0, (dx * nx + dy * ny + dz * nz) / d) * 0.75 + 0.25;
const f = (1 - d2 / R2); const k = (FULL ? f * f * 0.82 + f * f * f * f * 0.55 : f * f) * facing * L.i;
out[0] += L.r * k; out[1] += L.g * k; out[2] += L.b * k;
}
return out;
}
export function ambient(nx, ny, nz, sunVis = 1, out = [0, 0, 0]) {
const h = ny * 0.5 + 0.5;
const ndl = Math.max(0, nx * SUN.x + ny * SUN.y + nz * SUN.z) * sunVis;
for (let c = 0; c < 3; c++) {
const k = c === 0 ? 'r' : c === 1 ? 'g' : 'b';
out[c] = (PAL.groundAmb[k] * (1 - h) + PAL.skyAmb[k] * h) * K.amb + PAL.sunLight[k] * ndl * K.sun;
}
if (FULL) {
const hl = Math.hypot(SUN.x, SUN.z) || 1, side = (nx * SUN.x + nz * SUN.z) / hl, up = 1 - Math.abs(ny);
const warm = Math.max(0, side) * up * sunVis * 0.16 * K.sun, cool = Math.max(0, -side) * up * 0.2 * K.amb;
out[0] += PAL.horizonSun.r * warm + (PAL.skyAmb.r * 0.55 + PAL.zenith.r * 0.2) * cool;
out[1] += PAL.horizonSun.g * warm + (PAL.skyAmb.g * 0.6 + PAL.zenith.g * 0.2) * cool;
out[2] += PAL.horizonSun.b * warm + (PAL.skyAmb.b * 0.85 + PAL.zenith.b * 0.3) * cool;
}
return out;
}
export function fogUniforms() { return THREE.UniformsUtils.clone(THREE.UniformsLib.fog); }
export const SHADER_FOG_V = '#include <fog_pars_vertex>';
export const SHADER_FOG_F = '#include <fog_pars_fragment>';

