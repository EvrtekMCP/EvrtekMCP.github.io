
import { STORE } from './store.js?v=1.4.2-smooth1';
const KEY = 'driftline.diag.v1';
const q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
function load() { try { return JSON.parse(STORE.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
const saved = load();
export const DIAG = { nan: q.getAll('debug').includes('nan') || !!saved.nan, aa: q.get('aa') === '0' ? false : saved.aa !== false };
export function setDiag(k, v) { const s = load(); s[k] = v; try { STORE.setItem(KEY, JSON.stringify(s)); } catch (e) { } }
export const SAFE = `
#ifndef DD_SAFE_GLSL
#define DD_SAFE_GLSL
bool ddBad(float v) { return (floatBitsToUint(v) & 0x7f800000u) == 0x7f800000u; }
float ddSafe(float v) {
#ifdef DD_NANVIEW
  return v;
#else
  return ddBad(v) ? 0.0 : min(v, 64.0);
#endif
}
vec3 ddSafe(vec3 c) { return vec3(ddSafe(c.r), ddSafe(c.g), ddSafe(c.b)); }
#endif
`;
export function waitSafely(renderer, most = 20000) {
renderer.compileAsync = (scene, camera, target = null) => {
const left = renderer.compile(scene, camera, target), t0 = performance.now();
return new Promise((done) => {
const ask = () => {
for (const m of left) { const p = renderer.properties.get(m).currentProgram; if (!p || p.isReady()) left.delete(m); }
if (left.size && performance.now() - t0 < most) setTimeout(ask, 10); else done(scene);
};
ask();
});
};
}
export function installNanView() {
if (!DIAG.nan || typeof WebGL2RenderingContext === 'undefined') return false;
const P = WebGL2RenderingContext.prototype, src0 = P.shaderSource;
P.shaderSource = function (sh, src) {
if (!/gl_Position/.test(src) && /void\s+main\s*\(\s*\)/.test(src)) {
const out = /\bpc_fragColor\b/.test(src) ? 'pc_fragColor' : 'gl_FragColor';
src = src.replace(/(#version[^\n]*\n)/, '$1#define DD_NANVIEW 1\n').replace(/void\s+main\s*\(\s*\)/, 'void ddMainNanView()')
+ `\nbool ddBadNV(float v) { return (floatBitsToUint(v) & 0x7f800000u) == 0x7f800000u; }\nvoid main() { ddMainNanView(); vec4 c = ${out}; if (ddBadNV(c.r) || ddBadNV(c.g) || ddBadNV(c.b) || ddBadNV(c.a)) ${out} = vec4(1.0, 0.0, 1.0, 1.0); }\n`;
}
return src0.call(this, sh, src);
};
return true;
}

