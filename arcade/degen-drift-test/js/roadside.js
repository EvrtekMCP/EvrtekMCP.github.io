
import * as THREE from '../vendor/three/three.module.min.js?v=1.4.2-smooth1';
import { stripMaterial } from './world.js?v=1.4.2-smooth1';
import { FILTER_GLSL } from './scenery/city.js?v=1.4.2-smooth1';
import { SAFE } from './glsafe.js?v=1.4.2-smooth1';
import { QSTATE } from './quality.js?v=1.4.2-smooth1';
import { BAND } from './carpaint.js?v=1.4.2-smooth1';
const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const F3 = (n) => n.toFixed(3), G3 = (c) => `vec3(${F3(c.r)}, ${F3(c.g)}, ${F3(c.b)})`;
const calm = typeof matchMedia !== 'undefined' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
const fogU = () => THREE.UniformsUtils.clone(THREE.UniformsLib.fog);
function motion(ctx) {
if (ctx.uMove) return ctx.uMove; const u = (ctx.uMove = { value: 0, v: 0 }); let x = 0, z = 0, t0 = -9;
(ctx.pre ||= []).push((r, sc, cam) => { const p = cam.position, t = ctx.uTime.value, dt = t - t0; if (dt < 1e-4 && dt >= 0) return; const v = Math.hypot(p.x - x, p.z - z) / dt; u.v = dt > 0.3 || dt < 0 || v > 160 ? 0 : u.v + (v - u.v) * Math.min(1, dt * 8); x = p.x; z = p.z; t0 = t; u.value = u.v * 0.0025; });
return u;
}
const CROWN = { barrier: 0.9, parapet: 1.05, curb: 0.65, block: 1.1, rail: 0.82 };
const HASH = `float rsH(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
float rsN(float x) { float i = floor(x), f = x - i; return mix(rsH(i), rsH(i + 1.0), f * f * (3.0 - 2.0 * f)); }`;
const SKID = 'float sk = mix(0.62, smoothstep(0.3, 0.62, rsN(h * 40.0 + rsN(s * 0.7) * 2.5)), 1.0 - smoothstep(0.01, 0.04, fh));';
const CONCRETE = (hi, L, dirt) => `
  float b = s / ${F3(L)}, id = floor(b), r1 = rsH(id), r2 = rsH(id + 57.3), bw = w / ${F3(L)}, k1 = 1.0 - smoothstep(0.12, 0.5, bw), k2 = 1.0 - smoothstep(0.03, 0.14, w);
  c *= mix(1.0, 0.78 + 0.44 * r1, k1);${hi ? `
  c *= 1.0 + (texture2D(grain, vec2(s, h) * 0.9).r - 0.5) * 0.5 * k2; c *= 0.72 + 0.56 * texture2D(grain, vec2(s * 0.05, h * 0.23 + r1)).g; // pores, and the pour's own clouds` : ''}
  float rain = smoothstep(0.52, 0.92, rsN(s * 5.3)) * smoothstep(top - 0.12 - 0.62 * rsN(s * 1.7 + 4.0), top - 0.02, h); c *= 1.0 - 0.58 * rain * k2; ${SKID}
  float ft = 1.0 - smoothstep(0.02, 0.32, h - (ga.g - 0.5) * 0.5); c = mix(c, c * ${dirt}, ft * 0.8);
  float rub = smoothstep(0.48, 0.56, ga.g + 0.1 * zn + (r2 - 0.5) * 0.08) * smoothstep(0.2, 0.27, h) * (1.0 - smoothstep(0.54, 0.64, h)); c = mix(c, c * 0.1 + 0.003, rub * sk * (0.5 + 0.45 * zn));
  if (top < 1.0 && top > 0.7) c *= 1.0 - 0.85 * ddPulse(b * 2.0 - 0.4, 0.0, 0.2, bw * 2.0) * (1.0 - smoothstep(0.075, 0.075 + fh, h));
  float gap = ddPulse(b, 0.0, ${F3(0.045 / L)}, bw); c *= (1.0 - 0.86 * gap) * (1.0 + 0.5 * ddPulse(b - ${F3(0.045 / L)}, 0.0, ${F3(0.055 / L)}, bw) - 0.3 * ddPulse(b + ${F3(0.055 / L)}, 0.0, ${F3(0.055 / L)}, bw));
  c += tube * (0.05 + 0.6 * lum) * exp((h - top) * 9.0); // the neon on the crown, on the face under it`;
const STEEL = (hi, L) => `
  float b = (s - 0.42) / ${F3(L)}, bw = w / ${F3(L)}, u = fract(b) * ${F3(L)}, k2 = 1.0 - smoothstep(0.03, 0.14, w), kh = 1.0 - smoothstep(0.02, 0.07, fh), v0 = (h - 0.62) / 0.034, v1 = (h - 0.55) / 0.018, v2 = (h - 0.7) / 0.018;
  c *= 1.0 + kh * (0.4 * exp(-v1 * v1) + 0.55 * exp(-v2 * v2) - 0.5 * exp(-v0 * v0)); c *= 0.8 + 0.4 * ga.g;${hi ? `
  c *= 1.0 + (texture2D(grain, vec2(s, h) * 0.7).g - 0.5) * 0.42 * k2; float dn = texture2D(grain, vec2(s * 0.09, h * 0.5 + 0.2)).g; c *= 1.0 + 0.5 * (smoothstep(0.62, 0.7, dn) - smoothstep(0.7, 0.78, dn)) * kh; // spangle; dents, lit on their upper lip` : ''}
  float lap = min(u, ${F3(L)} - u), rs = smoothstep(0.47, 0.66, ga.g + 0.2 * exp(-lap * 2.2) + 0.14 * exp((0.44 - h) * 20.0)); c = mix(c, lum * vec3(0.92, 0.36, 0.13), rs * 0.68); ${SKID}
  float rub = smoothstep(0.49, 0.57, ga.g + 0.09 * zn) * smoothstep(0.48, 0.53, h) * (1.0 - smoothstep(0.7, 0.76, h)); c = mix(c, c * 0.14 + 0.003, rub * sk * (0.3 + 0.55 * zn));
  c *= (1.0 - 0.75 * ddPulse(b, 0.0, ${F3(0.03 / L)}, bw)) * (1.0 + 0.32 * ddPulse(b - ${F3(0.03 / L)}, 0.0, ${F3(0.3 / L)}, bw));
  vec2 bq = vec2(abs(u - 0.18) - 0.075, abs(h - 0.625) - 0.125); float bd = length(bq); c *= 1.0 + (1.0 - smoothstep(0.004, 0.03, w)) * (0.9 * (1.0 - smoothstep(0.014, 0.02, bd)) - 0.65 * (1.0 - smoothstep(0.02, 0.034, bd)));`;
const PLATE = (hi, L) => `
  float b = (s + h * 0.6) / ${F3(L)}, id = floor(b), r1 = rsH(id), bw = (w + 0.6 * fh) / ${F3(L)}, k1 = 1.0 - smoothstep(0.12, 0.5, bw), k2 = 1.0 - smoothstep(0.02, 0.07, w), inH = smoothstep(0.17, 0.17 + fh, h) * (1.0 - smoothstep(top - 0.09, top - 0.09 + fh, h));
  c *= mix(1.0, 0.68 + 0.64 * r1, k1) * (0.86 + 0.28 * ga.g);${hi ? ' c *= 1.0 + (texture2D(grain, vec2(s * 0.12, h * 1.9)).r - 0.5) * 0.3 * k2;' : ''}
  c *= 1.0 - 0.6 * (1.0 - smoothstep(0.15, 0.15 + fh, h)); c *= 1.0 - 0.55 * ddSpan(h, 0.5, 0.52, fh) + 0.4 * ddSpan(h, 0.52, 0.535, fh);
  c *= 1.0 - 0.6 * step(0.72, r1) * ddSpan(fract(b), 0.3, 0.7, bw) * ddPulse(h / 0.055, 0.0, 0.5, fh / 0.055) * ddSpan(h, 0.24, 0.45, fh);
  float gr = ddPulse(b, 0.0, ${F3(0.13 / L)}, bw), ln = ddPulse(b - ${F3(0.045 / L)}, 0.0, ${F3(0.04 / L)}, bw) * inH; c = c * (1.0 - 0.7 * gr) + c * 0.8 * ddPulse(b - ${F3(0.13 / L)}, 0.0, ${F3(0.03 / L)}, bw);
  c += tube * (ln * 1.7 + 0.13 * inH * k1 * exp(-abs(fract(b + 0.5) - 0.5 - ${F3(0.065 / L)}) * ${F3(L * 5)})) * (1.0 - 0.55 * zn); c += tube * lum * 0.8 * exp((h - top) * 9.0);`;
export function walls(mesh, ctx, S) {
const { track } = ctx, P = 8, n = track.n, g = mesh.geometry, p = g.attributes.position, a = new Float32Array(p.count * 4), hi = ctx.tier >= 2, region = ctx.course.scenery || ctx.course.region, half = p.count / 2;
const hit = [new Float32Array(n), new Float32Array(n)];
for (const z of track.zones) for (let d = -12; d < z.len + 12; d++) { const i = Math.floor(track.wrapS(z.s0 + d) / track.step) % n, k = sst(-12, 0, d) * (1 - sst(z.len, z.len + 12, d)); for (const q of [0, 1]) hit[q][i] = Math.max(hit[q][i], k * ((q ? -1 : 1) === -z.side ? 1 : 0.35)); }
const tube = [new THREE.Color(0, 0, 0), new THREE.Color(0, 0, 0)]; let rail = false, cast = false;
for (const q of [0, 1]) for (let v = 0; v <= n; v++) {
const i = v % n, W = S.wall(ctx, track.kind[i], q ? -1 : 1, i), r = W.prof === 'rail'; if (r) rail = true; else cast = true; if (W.strip) tube[q].copy(W.strip);
for (let k = 0; k < P; k++) { const j = q * half + v * P + k; a[j * 4] = v * track.step; a[j * 4 + 1] = p.getY(j) - track.y[i]; a[j * 4 + 2] = (q ? -1 : 1) * CROWN[W.prof]; a[j * 4 + 3] = hit[q][i] + (r ? 2 : 0); }
}
g.setAttribute('aWl', new THREE.BufferAttribute(a, 4));
const uMove = motion(ctx), plate = region === 'starway', L = region === 'canyon' ? 3 : 4, dirt = region === 'canyon' ? 'vec3(0.95, 0.5, 0.3)' : 'vec3(0.42, 0.39, 0.36)';
mesh.material.onBeforeCompile = (sh) => {
Object.assign(sh.uniforms, { grain: { value: ctx.grain }, uMove, uTubeL: { value: tube[0] }, uTubeR: { value: tube[1] } });
sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aWl; varying vec4 vWl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWl = aWl;');
sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vWl; uniform sampler2D grain; uniform float uMove; uniform vec3 uTubeL; uniform vec3 uTubeR;${FILTER_GLSL}${HASH}`).replace('#include <color_fragment>', `#include <color_fragment>
{ float s = vWl.x, h = vWl.y, top = abs(vWl.z), zn = clamp(vWl.w > 1.5 ? vWl.w - 2.0 : vWl.w, 0.0, 1.0), w = max(fwidth(s), 1e-4) + uMove, fh = max(fwidth(h), 1e-4); vec3 c = diffuseColor.rgb, tube = vWl.z > 0.0 ? uTubeL : uTubeR; float lum = dot(c, vec3(0.3, 0.55, 0.15));
  vec4 ga = texture2D(grain, vec2(s * 0.031, h * 1.15 + 0.37));
  ${plate ? PLATE(hi, 3.2) : (rail && cast ? 'if (vWl.w > 1.5) {' : '') + (rail ? STEEL(hi, 4 * track.step) : '') + (rail && cast ? '\n  } else {' : '') + (cast ? CONCRETE(hi, L, dirt) : '') + (rail && cast ? '\n  }' : '')}
  diffuseColor.rgb = c; }`);
};
}
const frame = (track, s, sd) => { const i = Math.floor(track.wrapS(s) / track.step) % track.n, c = track.point(s, 0); return { c: [c[0], c[1], c[2]], ox: track.tz[i] * sd, oz: -track.tx[i] * sd, tx: track.tx[i], tz: track.tz[i], half: track.half[i], i }; };
class Kit {
constructor(ctx) { this.ctx = ctx; this.pos = []; this.col = []; this.kind = []; this.uv = []; this.L = [0, 0, 0]; }
at(F, p) { return [F.c[0] + F.ox * p[0] + F.tx * p[2], F.c[1] + p[1], F.c[2] + F.oz * p[0] + F.tz * p[2]]; }
quad(a, b, c, d, n, col, k = 0, kind = 0, uv = null) {
const m = [0, 1, 2].map((q) => (a[q] + b[q] + c[q] + d[q]) / 4), e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], out = cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] > 0, U = uv || [[0.02, 0.02], [0.02, 0.02], [0.02, 0.02], [0.02, 0.02]];
const lt = k > 0 ? [k, k, k] : this.dark ? this.ctx.lampsAt(m[0], m[1], m[2], n[0], n[1], n[2], this.L).map((v) => v * 0.9 + 0.02) : this.ctx.light(m[0], m[1], m[2], n[0], n[1], n[2], this.L).map((v) => v * 1.3 + 0.05);
const P = [a, b, c, d]; for (const j of out ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { this.pos.push(...P[j]); this.col.push(col.r * lt[0], col.g * lt[1], col.b * lt[2]); this.kind.push(kind); this.uv.push(...U[j]); }
}
bar(F, p, q, wi, wt, col, k = 0, kind = 0) {
const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, hw = wi / 2, C = (e, sg, z) => { const b = e ? q : p; return this.at(F, [b[0] - uy * hw * sg, b[1] + ux * hw * sg, p[2] + z * wt / 2]); };
const w = (o, u, t) => [F.ox * o + F.tx * t, u, F.oz * o + F.tz * t];
this.quad(C(0, 1, -1), C(1, 1, -1), C(1, 1, 1), C(0, 1, 1), w(-uy, ux, 0), col, k, kind); this.quad(C(0, -1, -1), C(1, -1, -1), C(1, -1, 1), C(0, -1, 1), w(uy, -ux, 0), col, k, kind);
for (const z of [-1, 1]) this.quad(C(0, 1, z), C(1, 1, z), C(1, -1, z), C(0, -1, z), w(0, 0, z), col, k, kind);
this.quad(C(1, 1, -1), C(1, 1, 1), C(1, -1, 1), C(1, -1, -1), w(ux, uy, 0), col, k, kind); this.quad(C(0, 1, -1), C(0, 1, 1), C(0, -1, 1), C(0, -1, -1), w(-ux, -uy, 0), col, k, kind);
}
run(sd, s0, s1, o, h, wo, hh, col, ds = 3) {
const m = Math.max(1, Math.ceil((s1 - s0) / ds)), ring = (s) => { const F = frame(this.ctx.track, s, sd), O = typeof o === 'function' ? o(F) : o; return { F, p: [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([a, b]) => this.at(F, [O + a * wo / 2, h + b * hh / 2, 0])) }; }; let A = ring(s0);
const cap = (R, z) => this.quad(...R.p, [R.F.tx * z, 0, R.F.tz * z], col); cap(A, -1);
for (let j = 1; j <= m; j++) { const B = ring(s0 + (s1 - s0) * j / m); [[-1, 0], [0, 1], [1, 0], [0, -1]].forEach(([a, b], q) => this.quad(A.p[q], A.p[(q + 1) % 4], B.p[(q + 1) % 4], B.p[q], [A.F.ox * a, b, A.F.oz * a], col)); A = B; }
cap(A, 1);
}
geo() { const g = new THREE.BufferGeometry(), f = (v, k) => new THREE.Float32BufferAttribute(v, k); g.setAttribute('position', f(this.pos, 3)); g.setAttribute('color', f(this.col, 3)); return g; }
}
const BORE = Array.from({ length: 7 }, (_, k) => { const s = Math.sin(Math.PI * k / 13); return [Math.cos(Math.PI * k / 13), k ? Math.min(3.2, 6.4 * s) + Math.max(0, s - 0.55) * 7.5 : 0]; });
const bore = (h) => { for (let k = 1; k < 7; k++) if (h <= BORE[k][1]) { const [a, y] = BORE[k - 1], [b, z] = BORE[k]; return a + (b - a) * (h - y) / (z - y); } return BORE[6][0]; };
const POST = new THREE.Color(0.2, 0.19, 0.27), PLATE1 = new THREE.Color(0.08, 0.075, 0.11);
export function zonePosts(ctx, S, col) {
const { track } = ctx; if (!track.zones.length) return null; const K = new Kit(ctx), H = { a: [], b: [], q: [], w: [], i: [] }, feet = [];
for (const zn of track.zones) for (const sd of [1, -1]) {
let s = zn.s0; const kind = track.kind[Math.floor(track.wrapS(s) / track.step) % track.n], tun = kind === 2;
for (let t = 0; t < 4 && !tun; t++) { const p = track.point(s, sd * (frame(track, s, sd).half + 1)); if (ctx.mounts.every((M) => Math.hypot(M.x - p[0], M.z - p[2]) > 0.7)) break; s += 0.8; }
const F = frame(track, s, sd), prof = S.wall(ctx, kind, sd, F.i).prof, rail = prof === 'rail', crown = CROWN[prof], hw = F.half + 1.17;
const o0 = F.half + (rail ? 1.02 : prof === 'barrier' ? 0.85 : 0.82), out = (h) => (tun ? bore(h) * hw - 0.09 : o0 - Math.max(0, h - 2.35) * 0.6); K.dark = tun;
const p0 = K.at(F, [o0, 0, 0]), foot = tun ? crown + 0.05 : rail ? (kind === 3 ? -0.14 : Math.min(-0.1, ctx.ground(p0[0], p0[2], 0.15) - F.c[1] - 0.25)) : crown - 0.02, h1 = crown + 0.2, pt = (h, z = 0) => [out(h), h, z], seg = (hs, wi, wt, z, c, k, kd) => { for (let j = 1; j < hs.length; j++) K.bar(F, pt(hs[j - 1], z), pt(hs[j], z), wi, wt, c, k, kd); };
seg(tun ? [foot, 1.53, 2.95] : [foot, 2.35, 2.98], 0.12, 0.08, 0.05, POST); if (!tun) K.bar(F, [o0, rail ? 0.5 : crown - 0.03, 0.02], [o0, rail ? 0.66 : crown + 0.05, 0.02], 0.27, 0.3, PLATE1);
seg(tun ? [h1, 1.53, 1.98] : [h1, 1.98], 0.062, 0.062, -0.03, POST, 1, 1); seg(tun ? [2.1, 2.9] : [2.1, 2.35, 2.92], 0.062, 0.062, -0.03, POST, 1, 2);
for (const h of [h1 - 0.03, 2.04, tun ? 2.93 : 2.95]) K.bar(F, pt(h - 0.045, 0), pt(h + 0.045, 0), 0.17, 0.17, PLATE1);
if (rail && kind !== 3) ctx.placed.push({ x: p0[0], z: p0[2], r: 0.06, y0: F.c[1] + foot, what: 'zone post' }); feet.push([p0[0], F.c[1] + foot, p0[2]]);
const ax = tun ? -0.16 : 0; for (const [a, b, w] of [[h1, 1.98, 0], [2.1, 2.9, 1]]) { const A = K.at(F, [out(a) + ax, a, -0.05]), B = K.at(F, [out(b) + ax, b, -0.05]), k = H.w.length; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { H.a.push(...A); H.b.push(...B); H.q.push(x, y); H.w.push(w + (tun ? 2 : 0)); } H.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
}
const U = { zoneCol: col.zoneCol, sweetCol: col.sweetCol }, f = (v, k) => new THREE.Float32BufferAttribute(v, k), g = K.geo(); g.setAttribute('aKind', f(K.kind, 1));
const posts = new THREE.Mesh(g, new THREE.ShaderMaterial({
uniforms: Object.assign(fogU(), U), fog: true,
vertexShader: `attribute vec3 color; attribute float aKind; uniform vec3 zoneCol; uniform vec3 sweetCol; varying vec3 vC;
      #include <fog_pars_vertex>
      void main() { vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition; float k = 1.5 + 1.7 * (1.0 - smoothstep(10.0, 60.0, -mvPosition.z));
        vC = aKind < 0.5 ? color : mix(aKind < 1.5 ? zoneCol : sweetCol, vec3(1.0), 0.2) * k;
      #include <fog_vertex>
      }`,
fragmentShader: `varying vec3 vC;
      #include <fog_pars_fragment>
      void main() { gl_FragColor = vec4(vC, 1.0);
      #include <fog_fragment>
      #include <colorspace_fragment>
      }`,
})); posts.name = 'zone-posts'; posts.userData.feet = feet;
const h = new THREE.BufferGeometry(); h.setAttribute('position', f(H.a, 3)); h.setAttribute('aB', f(H.b, 3)); h.setAttribute('aQ', f(H.q, 2)); h.setAttribute('aW', f(H.w, 1)); h.setIndex(H.i);
const m = new THREE.ShaderMaterial({
uniforms: Object.assign(fogU(), U, { uPx: ctx.uPx, scale: { value: 1 } }), fog: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
vertexShader: `attribute vec3 aB; attribute vec2 aQ; attribute float aW; uniform vec3 zoneCol; uniform vec3 sweetCol; uniform float uPx; uniform float scale; varying vec3 vC; varying vec4 vQ;
      #include <fog_pars_vertex>
      void main() { vec4 a = modelViewMatrix * vec4(position, 1.0), b = modelViewMatrix * vec4(aB, 1.0); float z = -0.5 * (a.z + b.z), wh = mod(aW, 2.0);
        float r = aW > 1.5 ? 0.3 : mix(0.3, max(0.3, (wh < 0.5 ? 360.0 : 290.0) * scale * uPx), smoothstep(16.0, 70.0, z)); r = max(r, 2.5 * uPx * z);
        vec2 e = b.xy / max(-b.z, 0.1) - a.xy / max(-a.z, 0.1); e = length(e) > 1e-5 ? normalize(e) : vec2(0.0, 1.0); float hl = 0.5 * length(b.xy - a.xy);
        vec4 mvPosition = aQ.y < 0.0 ? a : b; mvPosition.xy += (vec2(e.y, -e.x) * aQ.x + e * aQ.y) * r; mvPosition.xyz *= 1.0 - min(0.4, (r + 0.1) / max(z, 0.1)); // (brought toward the lens by its own size: no wall cuts it)
        vQ = vec4(aQ.x * r, aQ.y * (hl + r), hl, r); vC = (wh < 0.5 ? zoneCol : sweetCol) * mix(0.95, 0.75, 1.0 - smoothstep(10.0, 60.0, z)); gl_Position = min(-a.z, -b.z) < 0.6 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
fragmentShader: `varying vec3 vC; varying vec4 vQ;${SAFE}
      #include <fog_pars_fragment>
      void main() { vec2 q = vec2(vQ.x, max(abs(vQ.y) - vQ.z, 0.0)) / vQ.w; float d = dot(q, q), a = (exp(-d * 6.0) * 0.8 + 0.3 * exp(-d * 2.2)) * (1.0 - smoothstep(0.5, 1.0, d)); if (a < 0.003) discard;
        #ifdef USE_FOG
        a *= exp(-fogDensity * fogDensity * vFogDepth * vFogDepth) * 0.85 + 0.15;
        #endif
        gl_FragColor = vec4(ddSafe(vC * a), 1.0); }`,
});
const halo = new THREE.Mesh(h, m); halo.name = 'zone-halos'; halo.frustumCulled = false; halo.renderOrder = 3; ctx.scaled.push(m); ctx.noReflect.push(halo); ctx.root.add(posts, halo);
return { show(on) { posts.visible = halo.visible = on; } };
}
const EVERY = 18, LONG = 7, HL = 3.78, FAST = [42, 53], WARM = new THREE.Color(1, 0.92, 0.79), STRIPE = { 'pine-hollow': '#2fd08a', 'widowmaker-gorge': '#ff3f6c', 'sawblade-drop': '#ffb42e' };
const stripOut = (F) => bore(HL) * (F.half + 1.17) - 0.16;
export function tunnelPlan(ctx) {
const { track } = ctx;
return ctx.tunnels.map((T) => { const sa = T.a * track.step, len = (T.b - T.a) * track.step, m = Math.max(1, Math.floor((len - 5) / EVERY) + 1), s0 = sa + (len - (m - 1) * EVERY) / 2, at = []; for (let k = 0; k < m; k++) at.push(s0 + k * EVERY);
for (const s of at) for (const sd of [1, -1]) for (const d of [-2.2, 2.2]) { const F = frame(track, s + d, sd), o = stripOut(F) - 0.25; ctx.lamps.push({ x: F.c[0] + F.ox * o, y: F.c[1] + HL - 0.05, z: F.c[2] + F.oz * o, r: WARM.r, g: WARM.g, b: WARM.b, i: 0.74, range: 13 }); }
return { T, sa: (T.a - 2.7) * track.step, sb: (T.b + 2.7) * track.step, at }; });
}
function signs(ctx) {
const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 128);
g.fillStyle = '#0a9a55'; g.fillRect(16, 0, 112, 112); g.fillStyle = '#ff6a1c'; g.fillRect(136, 0, 112, 112); g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
g.beginPath(); g.arc(76, 24, 9, 0, 7); g.fill(); g.lineWidth = 11; const L = (...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let k = 2; k < p.length; k += 2) g.lineTo(p[k], p[k + 1]); g.stroke(); };
L(68, 40, 60, 64); g.lineWidth = 8; L(68, 42, 88, 52, 98, 44); L(66, 42, 48, 46, 40, 58); L(60, 66, 78, 76, 74, 98); L(60, 66, 52, 84, 32, 86);
g.save(); g.translate(192, 56); g.rotate(-0.6); g.lineWidth = 15; g.beginPath(); g.arc(0, 26, 38, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); g.lineWidth = 22; L(-32, 6, -29, 16); L(32, 6, 29, 16); g.restore();
const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; ctx.disposables.push(t); return t;
}
const STRIP_GLSL = `uniform float uFast;
float strips(float u, float w) { return mix(ddPulse(u / ${F3(EVERY)} + ${F3(LONG / EVERY / 2)}, 0.0, ${F3(LONG / EVERY)}, w / ${F3(EVERY)}), ${F3(LONG / EVERY)}, uFast); }`;
export function tunnels(ctx, plan) {
const { track } = ctx, hi = ctx.tier >= 2, uMove = motion(ctx), uFast = { value: 0 }, f = (v, k) => new THREE.Float32BufferAttribute(v, k), stripe = new THREE.Color(STRIPE[ctx.course.id] || '#36f2ff');
const W = { p: [], l: [], s: [], o: [], m: [], i: [] }, Sg = { p: [], c: [], sd: [], i: [] }, R = { p: [], s: [], o: [], m: [], i: [] }, K = new Kit(ctx), lt = [0, 0, 0], HS = [0, 0.6, 1.0, 1.53, 2.0, 2.45, 2.88]; K.dark = true;
const STEEL1 = new THREE.Color(0.2, 0.2, 0.24), DARK = new THREE.Color(0.06, 0.06, 0.075), CAP = new THREE.Color(0.34, 0.33, 0.33);
for (const Q of plan) {
const s0 = Q.at[0], m = Math.ceil((Q.sb - Q.sa) / 1.2);
for (const sd of [1, -1]) {
const b0 = W.p.length / 3;
for (let v = 0; v <= m; v++) { const s = Q.sa + (Q.sb - Q.sa) * v / m, F = frame(track, s, sd), hw = F.half + 1.17;
for (const h of HS) { const o = bore(h) * hw - 0.05, x = F.c[0] + F.ox * o, y = F.c[1] + h, z = F.c[2] + F.oz * o; ctx.lampsAt(x, y, z, -F.ox * 0.97, 0.2, -F.oz * 0.97, lt); W.p.push(x, y, z); W.l.push(lt[0] + 0.02, lt[1] + 0.02, lt[2] + 0.025); W.s.push(s - s0, h); W.o.push(F.ox, F.oz, F.tx, F.tz); W.m.push(o, hw); } }
const N = HS.length; for (let v = 0; v < m; v++) for (let k = 0; k < N - 1; k++) { const a = b0 + v * N + k, b = a + N; W.i.push(a, b, a + 1, a + 1, b, b + 1); }
const at = (h, d) => (F) => bore(h) * (F.half + 1.17) - d; K.run(sd, Q.sa, Q.sb, at(2.92, 0.02), 2.92, 0.13, 0.09, CAP); K.run(sd, Q.sa + 0.5, Q.sb - 0.5, at(3.28, 0.17), 3.24, 0.24, 0.05, STEEL1); K.run(sd, Q.sa + 0.5, Q.sb - 0.5, at(3.28, 0.21), 3.295, 0.07, 0.06, DARK, 4); K.run(sd, Q.sa + 0.5, Q.sb - 0.5, at(3.28, 0.12), 3.295, 0.05, 0.05, new THREE.Color(0.5, 0.16, 0.03), 4);
for (const c of Q.at) {
K.run(sd, c - LONG / 2 - 0.12, c + LONG / 2 + 0.12, (F) => stripOut(F) + 0.07, HL + 0.02, 0.16, 0.26, DARK, 1.8);
const b = Sg.p.length / 3, q = 5; for (let v = 0; v <= q; v++) { const F = frame(track, c - LONG / 2 + LONG * v / q, sd), o = stripOut(F) - 0.04; for (const [e, h, d] of [[0, HL - 0.075, 0], [1, HL + 0.085, 0]]) { Sg.p.push(F.c[0] + F.ox * (o + d), F.c[1] + h, F.c[2] + F.oz * (o + d)); Sg.sd.push(e); Sg.c.push(3.1, 2.85, 2.45); } }
for (let v = 0; v < q; v++) { const a = b + v * 2, d = a + 2; Sg.i.push(a, d, a + 1, a + 1, d, d + 1, a, a + 1, d, a + 1, d + 1, d); }
for (const d of [-7, 0, 7]) { const F = frame(track, c + d, sd), h = 3.13, o = bore(h) * (F.half + 1.17); K.bar(F, [o + 0.05, h, 0], [o - 0.24, 3.2, 0], 0.05, 0.05, STEEL1); }
}
Q.at.forEach((c, k) => { if (k % 2 !== (sd > 0 ? 0 : 1) || k === Q.at.length - 1) return; const F = frame(track, c + EVERY / 2, sd), hw = F.half + 1.17, y = 2.12, h = 0.25, o = bore(y) * hw - 0.06, A = (out, u, z) => K.at(F, [out, u, z]), u0 = sd > 0 ? 17 / 256 : 137 / 256, u1 = u0 + 110 / 256, e = 0.34, ink = new THREE.Color(1, 1, 1);
const n = [(-F.ox - F.tx) * 0.707, 0, (-F.oz - F.tz) * 0.707], a = sd > 0 ? [u0, u1] : [u1, u0]; const L = sd > 0 ? [[a[0], 0.13], [a[0], 1]] : [[a[0], 0.13], [a[0], 1]], Rr = [[a[1], 1], [a[1], 0.13]];
K.quad(A(o, y - h, -e), A(o, y + h, -e), A(o - e, y + h, 0), A(o - e, y - h, 0), n, ink, 1.35, 0, [...L, ...Rr]);
K.quad(A(o, y - h, e), A(o, y + h, e), A(o - e, y + h, 0), A(o - e, y - h, 0), [(-F.ox + F.tx) * 0.707, 0, (-F.oz + F.tz) * 0.707], STEEL1); for (const v of [1, -1]) K.quad(A(o, y + v * h, -e), A(o, y + v * h, e), A(o - e, y + v * h, 0), A(o - e, y + v * h, 0), [0, v, 0], STEEL1); });
}
if (hi) { const b0 = R.p.length / 3; for (let v = 0; v <= m; v++) { const s = Q.sa + (Q.sb - Q.sa) * v / m, F = frame(track, s, 1), o = F.half + 0.5; for (const e of [-o, o]) { R.p.push(F.c[0] + F.ox * e, F.c[1] + 0.035, F.c[2] + F.oz * e); R.s.push(s - s0, e); R.o.push(F.ox, F.oz, F.tx, F.tz); R.m.push(stripOut(F)); } } for (let v = 0; v < m; v++) { const a = b0 + v * 2; R.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
}
const VS = `attribute vec2 aS; attribute vec4 aO; varying vec2 vS; varying vec4 vO; varying vec3 vW;
      #include <fog_pars_vertex>`, VM = `vS = aS; vO = aO; vW = position; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>`;
const gw = new THREE.BufferGeometry(); gw.setAttribute('position', f(W.p, 3)); gw.setAttribute('color', f(W.l, 3)); gw.setAttribute('aS', f(W.s, 2)); gw.setAttribute('aO', f(W.o, 4)); gw.setAttribute('aM', f(W.m, 2)); gw.setIndex(W.i);
const tiles = new THREE.Mesh(gw, new THREE.ShaderMaterial({
uniforms: Object.assign(fogU(), { grain: { value: ctx.grain }, uMove, uFast, uStripe: { value: stripe } }), fog: true, side: THREE.DoubleSide,
vertexShader: `${VS}
      attribute vec3 color; attribute vec2 aM; varying vec3 vL; varying vec2 vM;
      void main() { vL = color; vM = aM; ${VM}
      }`,
fragmentShader: `uniform sampler2D grain; uniform float uMove; uniform vec3 uStripe; varying vec2 vS; varying vec4 vO; varying vec3 vW; varying vec3 vL; varying vec2 vM;${SAFE}${FILTER_GLSL}
      ${HASH}
      ${STRIP_GLSL}
      #include <fog_pars_fragment>
      void main() { float s = vS.x, h = vS.y, w = max(fwidth(s), 1e-4) + uMove, fh = max(fwidth(h), 1e-4), row = floor(h / 0.21), x = s / 0.21, id = floor(x) + row * 71.0, r1 = rsH(id), k = 1.0 - smoothstep(0.2, 0.9, w / 0.21);
        float gr = 1.0 - (1.0 - ddPulse(x, 0.0, 0.066, w / 0.21)) * (1.0 - ddPulse(h / 0.21, 0.0, 0.066, fh / 0.21)), g = texture2D(grain, vec2(s * 0.043, h * 0.31 + 0.1)).g;
        vec3 a = vec3(0.62, 0.66, 0.65) * mix(1.0, 0.88 + 0.2 * r1, k); a *= 1.0 - 0.45 * step(0.992, r1) * k;
        float band = ddSpan(h, 1.26, 1.68, fh), ax = (mod(s, ${F3(EVERY)}) + abs(h - 1.47) * 1.5) / 0.85, ar = step(9.0, ax) * step(ax, 13.0) * ddPulse(ax, 0.3, 0.72, (w + 1.5 * fh) / 0.85) * ddSpan(h, 1.32, 1.62, fh);
        a = mix(a, uStripe * (0.62 + 0.2 * r1 * k), max(band, ddSpan(h, 1.12, 1.17, fh))); a = mix(a, vec3(0.78, 0.8, 0.76), ar);
        a = mix(a, vec3(0.17, 0.17, 0.17), gr * 0.62); a *= 1.0 - 0.8 * ddPulse(s / 6.0, 0.0, 0.007, w / 6.0);
        a *= mix(vec3(1.0), vec3(0.5, 0.46, 0.41), 0.75 * smoothstep(0.42, 0.7, g + 0.2 * (1.0 - smoothstep(0.6, 1.1, h)) + 0.12 * smoothstep(2.2, 2.9, h)));
        vec3 c = a * vL;
${hi ? `        // the far wall's strips in the glaze: where the look, mirrored, comes by them; each tile stands a hair out of true
        { vec3 V = normalize(vW - cameraPosition), N = normalize(vec3(-vO.x, 0.14 + (rsH(id + 9.0) - 0.5) * 0.035 * k, -vO.y) + vec3(vO.z, 0.0, vO.w) * (r1 - 0.5) * 0.03 * k), Rr = reflect(V, N); float ri = -dot(Rr.xz, vO.xy);
          if (ri > 0.01) { float t = (vM.x + vM.y * ${F3(bore(HL))}) / ri, dh = h + Rr.y * t - ${F3(HL)}, sg = 0.13 + 0.03 * t, F0 = 0.05 + 0.95 * pow(clamp(1.0 + dot(V, N), 0.0, 1.0), 5.0);
            c += ${G3(WARM)} * (2.3 * F0 * (1.0 - 0.8 * gr) * exp(-dh * dh / (sg * sg)) * (0.13 + 0.012 * t) / sg * strips(s + dot(Rr.xz, vO.zw) * t, 0.4 + 0.08 * t) * (1.0 - smoothstep(30.0, 75.0, t))); } }
` : ''}        gl_FragColor = vec4(ddSafe(c), 1.0);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
})); tiles.name = 'tunnel-tiles'; tiles.userData.pulse = { every: EVERY, uFast, v: uMove };
const gs = new THREE.BufferGeometry(); gs.setAttribute('position', f(Sg.p, 3)); gs.setAttribute('color', f(Sg.c, 3)); gs.setAttribute('aSide', f(Sg.sd, 1)); gs.setIndex(Sg.i);
const lights = new THREE.Mesh(gs, stripMaterial(ctx.uPx, 0.16)); lights.name = 'tunnel-lights'; lights.userData.mirror = 1;
const gk = K.geo(); gk.setAttribute('uv', f(K.uv, 2)); const kit = new THREE.Mesh(gk, new THREE.MeshBasicMaterial({ vertexColors: true, map: signs(ctx) })); kit.name = 'tunnel-kit'; ctx.root.add(tiles, lights, kit);
let sheen = null;
if (hi) {
const gr = new THREE.BufferGeometry(); gr.setAttribute('position', f(R.p, 3)); gr.setAttribute('aS', f(R.s, 2)); gr.setAttribute('aO', f(R.o, 4)); gr.setAttribute('aM', f(R.m, 1)); gr.setIndex(R.i);
sheen = new THREE.Mesh(gr, new THREE.ShaderMaterial({
uniforms: Object.assign(fogU(), { grain: { value: ctx.grain }, uFast }), fog: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
vertexShader: `${VS}
      attribute float aM; varying float vM; void main() { vM = aM; ${VM}
      }`,
fragmentShader: `uniform sampler2D grain; varying vec2 vS; varying vec4 vO; varying vec3 vW; varying float vM;${SAFE}${FILTER_GLSL}
      ${STRIP_GLSL}
      #include <fog_pars_fragment>
      void main() { vec3 V = normalize(vW - cameraPosition); float up = max(-V.y, 0.02), t = ${F3(HL)} / up, o = vS.y + dot(V.xz, vO.xy) * t, d = abs(o) - vM, sg = 0.3 + 0.045 * t, F0 = 0.03 + 0.6 * pow(1.0 - up, 6.0), g = texture2D(grain, vec2(vS.y * 0.4, vS.x * 0.05)).g;
        float a = F0 * exp(-d * d / (sg * sg)) * strips(vS.x + dot(V.xz, vO.zw) * t, 1.0 + 0.12 * t) * (0.45 + 1.1 * g) * (1.0 - smoothstep(45.0, 110.0, t));
        #ifdef USE_FOG
        a *= exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
        #endif
        gl_FragColor = vec4(ddSafe(${G3(WARM)} * a * 0.95), 1.0); }`,
})); sheen.name = 'tunnel-sheen'; sheen.renderOrder = 1; sheen.userData.mirror = 0; ctx.noReflect.push(sheen); ctx.root.add(sheen);
}
let hint = 0; const O = BAND.uBandO.value;
(ctx.pre ||= []).push((r, scene) => {
uFast.value = calm.matches ? 1 : sst(FAST[0], FAST[1], uMove.v); if (sheen) sheen.visible = QSTATE.tier >= 2; O.w = 0; if (QSTATE.tier < 2) return;
const car = scene.children.find((o) => o.userData.mirror === 2 && o.visible); if (!car) return; const p = car.position, q = track.closest(p.x, p.z, hint, 40); hint = q.i; if (track.kind[q.i] !== 2) return;
for (const Q of plan) { let s = q.i * track.step; if (s < Q.sa - 1) s += track.n * track.step; if (s > Q.sb + 1) continue; let c = Q.at[0]; for (const x of Q.at) if (Math.abs(x - s) < Math.abs(c - s)) c = x; const C = track.point(c, 0), i = Math.floor(track.wrapS(c) / track.step) % track.n; O.set(C[0], C[1], C[2], 0.85 * (1 - uFast.value)); BAND.uBandT.value.set(track.tx[i], 0, track.tz[i]); return; }
});
ctx.disposables.push({ dispose() { O.w = 0; } });
}

