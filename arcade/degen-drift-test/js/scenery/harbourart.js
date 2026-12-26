
import * as THREE from '../../vendor/three/three.module.min.js?v=1.4.2-smooth1';
import { SAFE } from '../glsafe.js?v=1.4.2-smooth1';
import { PAL } from '../look.js?v=1.4.2-smooth1';
import { FILTER_GLSL } from './city.js?v=1.4.2-smooth1';
const g3 = (c) => `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`;
const f = (n, d = 4) => Number(n).toFixed(d);
const fogU = () => THREE.UniformsUtils.clone(THREE.UniformsLib.fog);
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const AMB_GLSL = (ctx) => { const s = ctx.sun, kS = ctx.look.sunK ?? 1.25, kA = ctx.look.ambK ?? 0.62; return `
const vec3 HSUN = normalize(vec3(${f(s.x)}, ${f(s.y)}, ${f(s.z)}));
vec3 hbrAmb(vec3 n) {
  float h = n.y * 0.5 + 0.5, ndl = max(dot(n, HSUN), 0.0), side = dot(n.xz, HSUN.xz) / max(length(HSUN.xz), 1e-3), up = 1.0 - abs(n.y);
  vec3 c = mix(${g3(PAL.groundAmb)}, ${g3(PAL.skyAmb)}, h) * ${f(kA)} + ${g3(PAL.sunLight)} * ndl * ${f(kS)};
  c += ${g3(PAL.horizonSun)} * max(side, 0.0) * up * ${f(0.16 * kS)} + (${g3(PAL.skyAmb)} * vec3(0.55, 0.6, 0.85) + ${g3(PAL.zenith)} * vec3(0.2, 0.2, 0.3)) * max(-side, 0.0) * up * ${f(0.2 * kA)};
  return c;
}`; };
export const SKY_GLSL = (ctx) => `
vec3 hbrSky(vec3 d) {
  float h = d.y, sa = max(dot(d, HSUN), 0.0);
  vec3 c = mix(${g3(PAL.horizonAway)}, ${g3(PAL.sky)}, smoothstep(-0.02, 0.28, h));
  c = mix(c, ${g3(PAL.zenith)}, smoothstep(0.28, 0.9, h));
  c = mix(c, ${g3(PAL.horizonSun)}, clamp(pow(sa, 5.0) * (1.0 - smoothstep(-0.05, 0.5, h)) * 1.1, 0.0, 1.0));
  return c + ${g3(PAL.sunLight)} * pow(sa, 60.0) * 0.8;
}`;
export function boxMesh(ctx, items, { name = 'hbr-boxes' } = {}) {
if (!items.length) return null;
const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0);
const n = items.length, aK = new Float32Array(n * 4), aLamp = new Float32Array(n * 3);
const mat = new THREE.ShaderMaterial({
defines: ctx.tier < 2 ? { HBR_LITE: 1 } : {},
uniforms: Object.assign(fogU(), { grain: { value: ctx.grain } }), fog: true,
vertexShader: `attribute vec4 aK; attribute vec3 aLamp;
      flat varying vec3 vCol; flat varying vec3 vLamp; flat varying vec4 vK; flat varying vec3 vS; flat varying vec3 vNl; flat varying vec3 vAmb;
      varying vec3 vL; varying float vWy;
      #include <fog_pars_vertex>
      ${AMB_GLSL(ctx)}
      void main() {
        vec3 sx = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        vS = sx; vL = position * sx; vNl = normal; vK = aK; vCol = instanceColor; vLamp = aLamp;
        vAmb = hbrAmb(normalize(mat3(instanceMatrix) * (normal / sx)));
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0); vWy = wp.y;
        vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
fragmentShader: `uniform sampler2D grain;
      flat varying vec3 vCol; flat varying vec3 vLamp; flat varying vec4 vK; flat varying vec3 vS; flat varying vec3 vNl; flat varying vec3 vAmb;
      varying vec3 vL; varying float vWy;${SAFE}${FILTER_GLSL}
      #include <fog_pars_fragment>
      float hb1(float x) { return fract(sin(x * 91.7 + 3.1) * 43758.5453); }
      void main() {
        vec3 an = abs(vNl), paint = vCol, emit = vec3(0.0); float seed = vK.x, kind = vK.y, wear = vK.z, L = vS.x, H = vS.y, W = vS.z;
        float lum = dot(paint, vec3(0.3, 0.5, 0.2)); vec3 ink = lum > 0.16 ? paint * 0.22 + vec3(0.01, 0.01, 0.03) : vec3(0.62, 0.62, 0.6);
        vec3 col;
        if (an.y > 0.5) {
          // the roof: ribs across it, dirt, the corner castings
          float fu = max(fwidth(vL.x), 1e-4), rib = sin(vL.x * 20.944) * clamp(1.0 - fu / 0.1, 0.0, 1.0);
          col = paint * (0.74 + 0.07 * rib) * (0.8 + 0.4 * texture2D(grain, vL.xz * 0.13 + seed * 9.0).g);
          if (kind > 1.5) col = vec3(0.1, 0.1, 0.13) * (0.7 + 0.6 * texture2D(grain, vL.xz * 0.05 + seed).g);
        } else {
          bool endF = an.x > 0.5; float u = endF ? vL.z * sign(vNl.x) : vL.x * -sign(vNl.z), faceW = endF ? W : L, v = vL.y;
          float fu = max(fwidth(u), 1e-4), fv = max(fwidth(v), 1e-4), hw = faceW * 0.5;
          vec4 g2 = texture2D(grain, vec2(u, v) * 0.11 + seed * 5.0);
#ifdef HBR_LITE
          vec4 g1 = g2.grba;
#else
          vec4 g1 = texture2D(grain, vec2(u * 0.31 + seed * 7.0, v * 0.035 + seed * 3.0));
#endif
          if (kind < 1.5) {
            float inner = ddSpan(u, -hw + 0.14, hw - 0.14, fu) * ddSpan(v, 0.16, H - 0.14, fv), ribA = clamp(1.0 - fu / 0.11, 0.0, 1.0);
            bool door = endF && vNl.x > 0.0, mach = endF && vNl.x < 0.0 && kind > 0.5;
            col = paint * mix(0.8, 1.0, inner);
            if (door) {
              // the doors: two leaves, their lock rods and handles, a row of ticks where the plate is
              float rods = ddSpan(abs(abs(u) - 0.3), 0.0, 0.02, fu) + ddSpan(abs(abs(u) - 0.86), 0.0, 0.02, fu), bars = ddSpan(abs(v - 1.1), 0.0, 0.03, fv) * ddSpan(abs(abs(u) - 0.58), 0.0, 0.3, fu);
              col = mix(col, vec3(0.34, 0.35, 0.38), min(1.0, rods + bars) * inner * 0.85);
              col *= 1.0 - 0.6 * ddSpan(u, -0.015, 0.015, fu) * inner;
#ifndef HBR_LITE
              float tk = ddPulse(u / 0.11, 0.2, 0.72, fu / 0.11) * ddSpan(u, 0.14, 0.98, fu) * (ddSpan(v, H - 0.62, H - 0.5, fv) + ddSpan(v, H - 0.84, H - 0.74, fv) + ddSpan(v, H - 1.04, H - 0.96, fv) * step(0.4, seed));
              col = mix(col, ink, tk * 0.8);
#endif
            } else if (mach) {
              // a reefer's machinery end: louvres, the fan, a lit display
              float pan = ddSpan(abs(u), 0.0, hw - 0.2, fu) * ddSpan(v, 0.25, H - 0.3, fv);
              col = mix(col, vec3(0.2, 0.21, 0.24), pan * 0.85);
#ifndef HBR_LITE
              float lou = ddPulse(v / 0.085, 0.0, 0.45, fv / 0.085) * ddSpan(v, 0.3, H * 0.5, fv); col *= 1.0 - 0.5 * lou * pan;
              float fd = length(vec2(u - 0.42, v - H * 0.7)), ffw = max(fu, fv); col = mix(col, vec3(0.05), (1.0 - smoothstep(0.34 - ffw, 0.34 + ffw, fd)) * pan);
              col = mix(col, vec3(0.3), (1.0 - smoothstep(0.02, 0.02 + ffw, abs(fd - 0.36))) * pan * 0.7);
#endif
              float disp = ddSpan(u, -0.78, -0.42, fu) * ddSpan(v, H * 0.66, H * 0.74, fv);
              emit += mix(vec3(0.25, 1.0, 0.5), vec3(1.0, 0.55, 0.12), step(0.8, seed)) * disp * 1.6;
            } else {
              // corrugated steel: each rib has a lit face and a shaded one
              float rib = sin(u * 20.944);
              col *= 1.0 + (0.15 * rib - 0.05 * smoothstep(0.55, 1.0, -rib)) * ribA * inner;
              if (!endF) {
                // markings (no words): a block of bars, a diamond, a disc or leaning bars by the left end, ticks at the right
                vec2 b = vec2((u + hw - 0.7) / 1.5, (v - (H - 1.5)) / 1.05), fb = vec2(fu / 1.5, fv / 1.05); float kindM = floor(seed * 6.0), m = 0.0, inB = ddSpan(b.x, 0.0, 1.0, fb.x) * ddSpan(b.y, 0.0, 1.0, fb.y);
                if (kindM < 0.5) m = 0.0;
                else if (kindM < 1.5) m = ddSpan(b.y, 0.12, 0.4, fb.y) + ddSpan(b.y, 0.6, 0.88, fb.y);
                else if (kindM < 2.5) m = 1.0 - smoothstep(0.42 - fb.x, 0.42 + fb.x, abs(b.x - 0.5) * 0.7 + abs(b.y - 0.5));
                else if (kindM < 3.5) { float d = length((b - 0.5) * vec2(1.43, 1.0)); m = (1.0 - smoothstep(0.44 - fb.y, 0.44 + fb.y, d)) * smoothstep(0.24 - fb.y, 0.24 + fb.y, d); }
                else if (kindM < 4.5) m = ddPulse((b.x - b.y * 0.35) * 3.0, 0.15, 0.6, fb.x * 3.0);
                else m = ddSpan(b.x, 0.0, 0.3, fb.x) + ddSpan(b.y, 0.0, 0.26, fb.y) * ddSpan(b.x, 0.3, 1.0, fb.x);
                col = mix(col, mix(ink, vec3(0.75, 0.2, 0.5) * 0.6 + ink * 0.4, step(0.82, hb1(seed))), min(1.0, m) * inB * 0.9 * inner);
#ifdef HBR_LITE
                col = mix(col, ink, ddPulse(u / 0.2, 0.18, 0.7, fu / 0.2) * ddSpan(u, hw - 2.5, hw - 0.5, fu) * ddSpan(v, H - 0.72, H - 0.48, fv) * 0.75 * inner);
#else
                float tk = ddPulse(u / 0.2, 0.18, 0.7, fu / 0.2) * ddSpan(u, hw - 2.5, hw - 0.5, fu) * ddSpan(v, H - 0.72, H - 0.48, fv) + ddPulse(u / 0.12, 0.2, 0.7, fu / 0.12) * ddSpan(u, hw - 1.7, hw - 0.5, fu) * ddSpan(v, H - 0.98, H - 0.86, fv);
                col = mix(col, ink, tk * 0.75 * inner);
#endif
                if (kind > 0.5) col = mix(col, mix(vec3(0.1, 0.3, 0.6), vec3(0.65, 0.12, 0.14), step(0.5, hb1(seed + 0.3))) * 0.55, ddSpan(v, H * 0.36, H * 0.44, fv) * inner * 0.8); // a reefer's stripe
              }
            }
            // rust runs down from the top rail and the corners, dents and blotches, grime at the foot
            float rust = smoothstep(0.66 - 0.3 * wear, 0.92, g1.g) * (0.3 + 0.7 * wear) * (0.45 + 0.55 * (1.0 - inner) + 0.5 * smoothstep(H - 0.9, H, v));
            col = mix(col, col * 0.5 + vec3(0.12, 0.045, 0.02), clamp(rust, 0.0, 0.85));
            col *= (0.84 + 0.3 * g2.g) * (1.0 - 0.28 * (1.0 - smoothstep(0.0, 0.5, v)) * (0.5 + 0.5 * wear));
          } else {
            // a shed: ribbed cladding on a concrete plinth, a coloured band under the eaves, roll-up doors along the long
            // faces (some open on a lit bay), one big door in a gable, small high windows
            float ribA = clamp(1.0 - fu / 0.14, 0.0, 1.0), top = H, plinth = ddSpan(v, 0.0, 1.05, fv);
            col = paint * (1.0 + 0.12 * sin(u * 15.7) * ribA) * (0.82 + 0.3 * g2.g);
#ifndef HBR_LITE
            col = mix(col, paint * 0.45 + vec3(0.03, 0.02, 0.05), 0.75 * smoothstep(0.62, 0.9, g1.g) * smoothstep(top - 6.0, top, v)); // streaks under the eaves
#endif
            col = mix(col, mix(vec3(0.75, 0.2, 0.42), vec3(0.15, 0.55, 0.62), step(0.5, seed)) * 0.5, ddSpan(v, top - 1.5, top - 0.9, fv) * 0.85);
            col = mix(col, vec3(0.17, 0.165, 0.19) * (0.8 + 0.4 * g2.g), plinth);
            float bayW = endF ? faceW : 9.0, bx = endF ? u / bayW + 0.5 : (u + hw) / bayW, bi = floor(bx), bu = (fract(bx) - 0.5) * bayW, hh = hb1(bi * 1.37 + seed * 17.0 + (endF ? 5.0 : 0.0) + sign(vNl.x + vNl.z) * 3.0);
            float dw = endF ? min(3.4, hw - 1.0) : 2.3, dt = endF ? min(6.4, top - 2.0) : min(5.4, top - 2.2), d0 = endF ? 0.15 : 1.05;
            float inD = ddSpan(bu, -dw, dw, fu) * ddSpan(v, d0, dt, fv) * step(endF ? 0.35 : 0.12, hh) * ((endF || (bi > 0.5 && bi < floor(faceW / bayW) - 0.5)) ? 1.0 : 0.0);
            float open = hh > 0.72 ? 1.0 : hh > 0.58 ? 0.45 : 0.0, gap = d0 + (dt - d0) * open; // how far up the shutter is
            vec3 shut = vec3(0.3, 0.31, 0.35) * (0.8 + 0.25 * ddPulse(v / 0.24, 0.0, 0.5, fv / 0.24)) * (0.75 + 0.4 * g2.g);
            // inside: the bay's light on stacked goods, darker toward the floor
#ifdef HBR_LITE
            vec3 inside = vec3(1.0, 0.74, 0.42) * (0.4 + 0.5 * smoothstep(d0, d0 + 2.5, v));
#else
            float px2 = floor(bu / 1.1), stk = step(v - d0, 0.7 + 2.6 * hb1(px2 * 7.3 + bi * 3.1 + seed * 5.0));
            vec3 inside = mix(vec3(1.0, 0.74, 0.42), vec3(0.62, 0.86, 1.0), step(0.86, hb1(bi + seed * 3.0))) * mix(0.95, 0.28 + 0.2 * hb1(px2 + bi), stk) * (0.55 + 0.45 * smoothstep(d0, d0 + 2.5, v));
#endif
            float isOpen = ddSpan(v, d0, gap, fv) * step(0.01, open);
            col = mix(col, shut, inD * (1.0 - isOpen)); col = mix(col, vec3(0.02), inD * isOpen); emit += inside * inD * isOpen * 1.25;
            // a lamp over each door, a few high windows between
            float lampD = ddSpan(bu, -0.5, 0.5, fu) * ddSpan(v, dt + 0.45, dt + 0.62, fv) * step(0.12, hh) * (endF ? 0.0 : 1.0);
            emit += vec3(1.0, 0.82, 0.55) * lampD * 2.2;
#ifndef HBR_LITE
            float win = ddSpan(abs(bu) - (bayW * 0.5 - 1.3), -0.7, 0.7, fu) * ddSpan(v, top - 3.4, top - 2.2, fv) * step(top, 40.0) * step(9.0, top) * (endF ? 0.0 : 1.0), wl = step(0.55, hb1(bi * 2.9 + seed * 11.0));
            col = mix(col, vec3(0.03, 0.03, 0.05), win); emit += vec3(1.0, 0.8, 0.5) * win * wl * 0.7;
            // yellow and black along the dock's edge
            col = mix(col, mix(vec3(0.6, 0.45, 0.04), vec3(0.03), ddPulse((u + v) / 0.5, 0.0, 0.5, (fu + fv) / 0.5)), ddSpan(v, 0.8, 1.05, fv) * (endF ? 0.0 : 1.0) * 0.8);
#endif
          }
        }
        float ao = 0.58 + 0.42 * smoothstep(0.0, 2.4, vWy - vK.w);
        col = col * ((vAmb * 1.35 + 0.05) * ao + vLamp * 0.85) + emit;
        gl_FragColor = vec4(ddSafe(col), 1.0);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
});
const im = new THREE.InstancedMesh(g, mat, n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), Lp = [0, 0, 0];
items.forEach((t, k) => {
e.set(0, t.ry || 0, 0); q.setFromEuler(e); m4.compose(v.set(t.x, t.y, t.z), q, s.set(t.l, t.h, t.w)); im.setMatrixAt(k, m4); im.setColorAt(k, t.col);
ctx.lampsAt(t.x, t.y + t.h * 0.5, t.z, 0, 0.3, 0, Lp); aLamp.set(Lp, k * 3);
aK.set([t.seed ?? 0.5, t.kind || 0, t.wear ?? 0.3, t.base ?? t.y], k * 4);
});
g.setAttribute('aK', new THREE.InstancedBufferAttribute(aK, 4)); g.setAttribute('aLamp', new THREE.InstancedBufferAttribute(aLamp, 3));
im.name = name; im.userData.mirror = 2; ctx.root.add(im);
return im;
}
export function zoneMap(ctx, plan, size = ctx.tier >= 2 ? 384 : 192) {
const { x0, z0, ext } = ctx.terrainBox, data = new Uint8Array(size * size * 4);
for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
const x = x0 + (i + 0.5) / size * ext, z = z0 + (j + 0.5) / size * ext, o = (j * size + i) * 4, zn = plan.zone(x, z);
data[o] = Math.max(0, Math.min(255, Math.round((plan.sdf(x, z) / 48 + 0.5) * 255)));
data[o + 1] = zn === 1 ? 255 : 0; data[o + 2] = zn === 2 ? 255 : 0; data[o + 3] = zn === 3 ? 255 : 0;
}
const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; ctx.disposables.push(t);
return { tex: t, box: new THREE.Vector4(x0, z0, 1 / ext, size) };
}
const HILLS_GLSL = `
      vec3 hbrHill(vec2 p, float dist, vec4 gA, vec4 gB, vec4 gC) {
        vec3 N = normalize(vN); float n1 = gB.g, n2 = gA.g, fine = mix(gA.r, gC.r, 0.5), blot = mix(gA.r, gC.g, 0.6);
        float slope = 1.0 - N.y + (n2 - 0.5) * 0.12, bench = 1.0 - smoothstep(0.03, 0.1, slope);
        vec3 fl = mix(vec3(0.052, 0.038, 0.036), vec3(0.092, 0.056, 0.037), smoothstep(0.3, 0.7, n2 + (blot - 0.5) * 0.5));
        fl = mix(fl, vec3(0.032, 0.066, 0.042), smoothstep(0.44, 0.58, n1 + (blot - 0.5) * 0.4) * 0.9);
        fl = mix(fl, vec3(0.105, 0.1, 0.045) * (0.7 + 0.6 * n2), bench * smoothstep(0.4, 0.62, n1 * 0.6 + n2 * 0.5));
        fl = mix(fl, vec3(0.115, 0.05, 0.095), smoothstep(0.58, 0.7, n2 * 0.55 + gB.r * 0.25 + (1.0 - n1) * 0.3) * 0.75);
        fl = mix(fl, vec3(0.15, 0.066, 0.03), smoothstep(0.56, 0.68, n1 * 0.35 + (1.0 - n2) * 0.65) * 0.7);
        fl *= 0.5 + 0.95 * fine;
        // the rock: beds of harder and softer stone, a dark line under each ledge
        float rockK = smoothstep(0.27, 0.36, slope), scree = smoothstep(0.17, 0.26, slope) * smoothstep(0.4, 0.6, n1) * (1.0 - rockK);
        float sy = vW.y * 0.23 + n2 * 1.5 + n1 * 2.4 + dot(vW.xz, vec2(0.021, -0.013)), lw = max(fwidth(sy), 0.02), ledge = (1.0 - smoothstep(0.0, 0.08 + 0.22 * gA.r + lw, abs(fract(sy) - 0.5))) * clamp(0.07 / lw, 0.0, 1.0) * smoothstep(0.42, 0.6, blot + (n2 - 0.5) * 0.6);
#ifdef HBR_LITE
        float band = n2, relief = 0.8 + 0.4 * n2, crown = gA.r;
#else
        float band = texture2D(grain, vec2(n1 * 0.21 + 0.13, sy * 0.137)).g;
        vec2 L = normalize(HSUN.xz); float b2 = texture2D(grain, (p + L * 1.6) * 0.047).g, bf = texture2D(grain, (p + L * 0.26) * 0.33).g, nk = 1.0 - smoothstep(60.0, 200.0, dist);
        float relief = clamp(1.0 + (n2 - b2) * 2.6 + (gC.g - mix(0.5, bf, nk)) * 1.5, 0.4, 1.8);
        float crown = texture2D(grain, vec2(p.x * 0.158 - p.y * 0.105, p.x * 0.105 + p.y * 0.158) + n2 * 0.5).g;
#endif
        float bed = floor(sy + 0.5), far1 = clamp(0.16 / lw, 0.0, 1.0), sh = mix(0.5, fract(sin(bed * 12.9898) * 43758.5453), far1), lip = smoothstep(0.12, 0.0, fract(sy + 0.5)) * far1; // each bed its own shade, light on its upper edge
        vec3 rock = mix(vec3(0.05, 0.04, 0.066), vec3(0.165, 0.118, 0.146), smoothstep(0.2, 0.8, band * 0.45 + sh * 0.55)) * (0.5 + 0.95 * fine) * (1.0 - 0.45 * ledge) * (1.0 + 0.35 * lip);
        vec3 alb = mix(mix(fl, vec3(0.12, 0.088, 0.105) * (0.4 + 1.1 * fine), scree * 0.8), rock, rockK);
        // where the standing trees thin out with distance their crowns are painted: a dark field, tops in the light
        float far = smoothstep(170.0, 420.0, dist) * (1.0 - rockK) * smoothstep(0.34, 0.5, n1 + (n2 - 0.5) * 0.4) * smoothstep(3.0, 9.0, vW.y);
        alb = mix(alb, vec3(0.03, 0.062, 0.05) * (0.45 + 1.5 * mix(smoothstep(0.42, 0.78, crown), 0.45, smoothstep(260.0, 620.0, dist))), far * 0.85);
        alb = mix(${g3(PAL.sand)} * (0.7 + 0.5 * fine), alb, smoothstep(1.2, 2.6, vW.y + (n2 - 0.5) * 1.6)); // the shore
        // the sunset, on the slopes that look at it
        float face = max(dot(N.xz, HSUN.xz) / length(HSUN.xz), 0.0) * smoothstep(0.02, 0.2, 1.0 - N.y);
        return alb * (vLight * relief + ${g3(PAL.horizonSun)} * face * relief * 0.45);
      }`;
export function deckMaterial(ctx, Z, { deck = -0.5, sea = -1.6, edge = false, rect = null, hills = false } = {}) {
return new THREE.ShaderMaterial({
defines: Object.assign(edge ? { HBR_EDGE: 1 } : {}, hills ? { HBR_HILL: 1 } : {}, ctx.tier < 2 ? { HBR_LITE: 1 } : {}),
uniforms: Object.assign(fogU(), { grain: { value: ctx.grain }, tZone: { value: Z.tex }, uBox: { value: Z.box }, time: ctx.uTime }), fog: true,
polygonOffset: edge, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
vertexShader: `attribute vec3 color; varying vec3 vLight; varying vec3 vW; varying vec2 vE;${hills ? ' varying vec3 vN;' : ''}
      #include <fog_pars_vertex>
      void main() { vLight = color; vE = uv;${hills ? ' vN = normal;' : ''} vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
fragmentShader: `uniform sampler2D grain; uniform sampler2D tZone; uniform vec4 uBox; uniform float time; varying vec3 vLight; varying vec3 vW; varying vec2 vE;${hills ? ' varying vec3 vN;' : ''}${SAFE}${FILTER_GLSL}
      #include <fog_pars_fragment>
      ${AMB_GLSL(ctx)}
      ${SKY_GLSL(ctx)}${hills ? HILLS_GLSL : ''}
      float hz(vec2 c) { return fract(sin(dot(floor(c), vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec2 p = vW.xz; vec3 Vv = vW - cameraPosition; float dist = length(Vv); vec3 V = Vv / max(dist, 1e-3);
        vec3 dn = cross(dFdx(vW), dFdy(vW)); float ny = abs(dn.y) / max(length(dn), 1e-6);
        vec4 zn = texture2D(tZone, (p - uBox.xy) * uBox.z);
${hills ? `        // (on the pass a steep face reads its grain across and up, not from above, where it ran down in stripes; the slopes handed over so no seam shows)
        vec3 hN = normalize(vN); vec4 gB = texture2D(grain, p * 0.0073 + 0.31); bool up = hN.y + (gB.g - 0.5) * 0.3 < 0.74; vec2 pf = abs(hN.x) > abs(hN.z) ? vW.zy : vW.xy, dxz = dFdx(p), dyz = dFdy(p); vec3 wx = dFdx(vW), wy = dFdy(vW);
        vec2 pg = up ? pf : p, pdx = up ? (abs(hN.x) > abs(hN.z) ? wx.zy : wx.xy) : dxz, pdy = up ? (abs(hN.x) > abs(hN.z) ? wy.zy : wy.xy) : dyz;
        vec4 gA = textureGrad(grain, pg * 0.047, pdx * 0.047, pdy * 0.047);` : '        vec4 gA = texture2D(grain, p * 0.047), gB = texture2D(grain, p * 0.0073 + 0.31);'}
#ifdef HBR_LITE
        vec4 gC = vec4(0.5); float oil = gB.r * 0.0 + smoothstep(0.66, 0.8, gB.g), pud = 1.0 - smoothstep(0.28, 0.34, gB.g);
#else
        vec4 gC = ${hills ? 'textureGrad(grain, pg * 0.33, pdx * 0.33, pdy * 0.33)' : 'texture2D(grain, p * 0.33)'}; float nearK = 1.0 - smoothstep(60.0, 200.0, dist); gC = mix(vec4(0.5), gC, nearK);
        float oil = smoothstep(0.62, 0.8, texture2D(grain, p * 0.021 + 0.7).g), pud = smoothstep(0.6, 0.66, texture2D(grain, p * 0.0137 + 0.53).g + zn.a * 0.07);
#endif
        float onDeck = (1.0 - smoothstep(0.3, 0.9, abs(vW.y - ${f(deck, 2)}))) * smoothstep(0.7, 0.9, ny)${rect ? ` * step(${f(rect[0], 1)}, p.x) * step(p.x, ${f(rect[2], 1)}) * step(${f(rect[1], 1)}, p.y) * step(p.y, ${f(rect[3], 1)})` : ''};
        // concrete in slabs: a tone each, joints, stains, the fine grit
        vec2 sl = p / 6.0, fs = max(fwidth(sl), vec2(1e-4)); float farS = smoothstep(0.15, 0.6, max(fs.x, fs.y));
        float joint = max(1.0 - ddPulse(sl.x, 0.012, 1.0, fs.x), 1.0 - ddPulse(sl.y, 0.012, 1.0, fs.y));
        vec3 conc = vec3(0.2, 0.19, 0.215) * (0.78 + 0.38 * gB.g) * (0.9 + 0.2 * gA.g) * (0.92 + 0.16 * gC.r) * (1.0 + 0.14 * (mix(hz(sl), 0.5, farS) - 0.5));
        conc *= 1.0 - 0.5 * joint;
        conc *= 1.0 - 0.45 * oil; // oil and tyre-dark patches
        // the yards: painted bays (a slot's outline, a lane's edge), worn
        if (zn.g > 0.01) { vec2 q = vec2(p.x / 6.4, p.y / 2.9), fq = max(fwidth(q), vec2(1e-4));
          float ln = max(1.0 - ddPulse(q.x, 0.012, 1.0, fq.x), 1.0 - ddPulse(q.y, 0.03, 1.0, fq.y)) * (0.35 + 0.65 * smoothstep(0.35, 0.6, gB.g + gA.g * 0.3));
          ln *= step(mod(floor(q.x), 14.0), 11.5) * step(mod(floor(q.y), 11.0), 5.5); // the slots only: the lanes are bare
          conc = mix(conc, vec3(0.5, 0.39, 0.06) * (0.6 + 0.5 * gA.g), ln * zn.g * 0.7); }
        // the pier: planks across it, their gaps, their own greys, butt joints
        if (zn.b > 0.01) { vec2 q = vec2(p.x / 4.2, p.y / 0.21), fq = max(fwidth(q), vec2(1e-4)); float row = floor(q.y), farP = smoothstep(0.2, 0.7, fq.y);
          float gap = max(1.0 - ddPulse(q.y, 0.07, 1.0, fq.y), 1.0 - ddPulse(q.x + hz(vec2(row, 3.0)), 0.006, 1.0, fq.x));
          vec3 wood = vec3(0.2, 0.165, 0.14) * (0.7 + 0.5 * mix(hz(vec2(row, 1.0)), 0.5, farP)) * (0.8 + 0.4 * gA.g) * (1.0 - 0.6 * gap);
          conc = mix(conc, wood, zn.b); }
        // the market: wet setts, dark and shining
        if (zn.a > 0.01) { vec2 q = vec2(p.x / 0.36 + 0.5 * mod(floor(p.y / 0.18), 2.0), p.y / 0.18), fq = max(fwidth(q), vec2(1e-4)); float farP = smoothstep(0.2, 0.7, max(fq.x, fq.y));
          float gap = max(1.0 - ddPulse(q.x, 0.08, 1.0, fq.x), 1.0 - ddPulse(q.y, 0.1, 1.0, fq.y));
          vec3 sett = vec3(0.13, 0.12, 0.15) * (0.75 + 0.5 * mix(hz(q), 0.5, farP)) * (0.8 + 0.4 * gB.g) * (1.0 - 0.45 * gap);
          conc = mix(conc, sett, zn.a); }
#ifdef HBR_EDGE
        // the quay's edge: a yellow line, the crane rails set in the concrete (a quay), a timber kerb (a pier)
        { float fe = max(fwidth(vE.x), 1e-4), quay = 1.0 - step(0.5, vE.y);
          conc = mix(conc, vec3(0.55, 0.42, 0.05) * (0.6 + 0.5 * gA.g), ddSpan(vE.x, 0.5, 0.78, fe) * quay * 0.85 * onDeck);
          float rails = ddSpan(abs(vE.x - 3.0), 0.0, 0.07, fe) + ddSpan(abs(vE.x - 19.0), 0.0, 0.07, fe);
          conc = mix(conc, vec3(0.3, 0.3, 0.34), min(1.0, rails) * quay * 0.9 * onDeck);
          conc = mix(conc, vec3(0.12, 0.095, 0.08), ddSpan(vE.x, 0.0, 0.32, fe) * (1.0 - quay) * onDeck); }
#endif
        // puddles: the sky held in them
        float pm = pud * onDeck * (1.0 - zn.b);
        float fres = 0.03 + 0.97 * pow(clamp(1.0 + V.y, 0.0, 1.0), 5.0);
        vec3 col = conc * vLight * 1.15;
        col += vLight * zn.a * (0.1 + 0.5 * fres) * 0.5 * (0.6 + 0.4 * gB.g); // the wet setts' sheen under the lamps
        vec3 Rr = reflect(V, vec3(0.0, 1.0, 0.0)); Rr.xz += (gA.gg - 0.5) * 0.04;
#ifdef HBR_LITE
        col = mix(col, col * 0.4 + ${g3(PAL.horizonAway)} * (0.05 + 0.4 * fres) + vLight * 0.25 * fres, pm);
#else
        col = mix(col, col * 0.4 + hbrSky(normalize(Rr)) * (0.1 + 0.7 * fres) + vLight * 0.25 * fres, pm);
#endif
        // what is not deck: the land as it was painted (its colour is in the vertex), the quay's wall with its tide line
        vec3 land = ${hills ? 'hbrHill(pg, dist, gA, gB, gC)' : 'vLight * (0.78 + 0.5 * gA.r * gA.g + 0.12)'};
#ifdef HBR_EDGE
        { float wet = 1.0 - smoothstep(${f(sea + 0.25, 2)}, ${f(sea + 0.9, 2)}, vW.y), streak = texture2D(grain, vec2((p.x + p.y) * 0.21, vW.y * 0.03)).g;
          land = vLight * mix(vec3(0.21, 0.2, 0.225) * (0.6 + 0.6 * streak) * (0.9 + 0.2 * gC.r), vec3(0.045, 0.06, 0.05), wet * 0.85) * 1.15;
          land = mix(land, vLight * vec3(0.1, 0.08, 0.065) * (0.7 + 0.6 * streak), step(0.5, vE.y) * (1.0 - wet * 0.7)); }
#endif
        col = mix(land, col, onDeck);
        gl_FragColor = vec4(ddSafe(col), 1.0);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
});
}
export function rippleTex(ctx, size = 128, seed = 41) {
const R = rng(seed), W = []; for (let k = 0; k < 14; k++) { const kx = Math.round((R() - 0.5) * 14), ky = Math.round((R() - 0.5) * 14); if (kx || ky) W.push([kx, ky, R() * 6.283, 1 / Math.hypot(kx, ky)]); }
const data = new Uint8Array(size * size * 4);
for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
let dx = 0, dy = 0, h = 0;
for (const [kx, ky, ph, a] of W) { const t = 6.283185 * (kx * x + ky * y) / size + ph; h += a * Math.cos(t); dx -= a * kx * Math.sin(t); dy -= a * ky * Math.sin(t); }
const o = (y * size + x) * 4; data[o] = Math.max(0, Math.min(255, 128 + dx * 14)); data[o + 1] = Math.max(0, Math.min(255, 128 + dy * 14)); data[o + 2] = Math.max(0, Math.min(255, 128 + h * 40)); data[o + 3] = 255;
}
const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; ctx.disposables.push(t);
return t;
}
export function seaMaterial(ctx, Z, { level = -1.6, mirror = null, dry = null } = {}) {
const M = !!mirror, rip = rippleTex(ctx, ctx.tier >= 2 ? 128 : 64);
return new THREE.ShaderMaterial({
defines: ctx.tier < 2 ? { HBR_LITE: 1 } : {},
uniforms: Object.assign(fogU(), { time: ctx.uTime, tRip: { value: rip }, grain: { value: ctx.grain }, tZone: { value: Z.tex }, uBox: { value: Z.box }, uDry: { value: new THREE.Vector4(...(dry || [1e6, 1e6, 1e6, 1e6])) } }, M ? mirror : {}), fog: true,
vertexShader: `varying vec3 vW;
      #include <fog_pars_vertex>
      void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
fragmentShader: `uniform float time; uniform sampler2D tRip; uniform sampler2D grain; uniform sampler2D tZone; uniform vec4 uBox; uniform vec4 uDry; varying vec3 vW;${M ? ' uniform sampler2D tRefl; uniform mat4 uReflM; uniform vec2 uRefl;' : ''}${SAFE}
      #include <fog_pars_fragment>
      ${AMB_GLSL(ctx)}
      ${SKY_GLSL(ctx)}
      void main() {
        vec2 p = vW.xz;
        if (p.x > uDry.x && p.x < uDry.z && p.y > uDry.y && p.y < uDry.w) discard;
        vec3 Vv = vW - cameraPosition; float dist = length(Vv); vec3 V = Vv / max(dist, 1e-3);
        // the swell, and two layers of chop crossing it; far off the chop is under a pixel and settles (no sparkle)
        float a = time * 0.9, calm = 1.0 / (1.0 + dist * 0.012);
        vec2 sw = vec2(cos(p.x * 0.09 + a) * 0.5 + cos((p.x + p.y) * 0.05 - a * 0.7) * 0.4, cos(p.y * 0.11 + a * 1.2) * 0.5 + cos((p.x - p.y) * 0.21 + a * 1.6) * 0.25);
        vec4 r1 = texture2D(tRip, p * 0.043 + vec2(time * 0.021, time * 0.013)); vec2 c1 = r1.rg - 0.5;
#ifdef HBR_LITE
        vec2 c2 = c1.yx * 0.6; float fo = r1.b;
#else
        vec2 c2 = texture2D(tRip, p * 0.117 - vec2(time * 0.034, -time * 0.027)).rg - 0.5; float fo = texture2D(grain, p * 0.19 + vec2(time * 0.03, -time * 0.02)).g;
#endif
        vec2 gn = sw * 0.07 + c1 * 0.5 + c2 * 0.42 * calm;
        vec3 n = normalize(vec3(gn.x, 1.0, gn.y));
        vec3 Rr = reflect(V, n); Rr.y = abs(Rr.y);
        float fres = 0.04 + 0.96 * pow(clamp(1.0 - dot(-V, n), 0.0, 1.0), 5.0);
        vec3 refl = hbrSky(Rr);
${M ? `        // the port in the water: the mirror, pushed about by the ripples and smeared down the way a light's column is
        if (uRefl.x > 0.5) {
          vec4 rc = uReflM * vec4(vW, 1.0); vec2 ruv = rc.xy / rc.w + gn * vec2(0.05, 0.11) / (1.0 + dist * 0.012);
          float lod = 1.2 + uRefl.y;
          vec3 mr = textureLod(tRefl, ruv, lod).rgb * 0.36 + (textureLod(tRefl, ruv + vec2(0.0, 0.022), lod + 1.0).rgb + textureLod(tRefl, ruv - vec2(0.0, 0.022), lod + 1.0).rgb) * 0.2 + (textureLod(tRefl, ruv + vec2(0.0, 0.06), lod + 2.0).rgb + textureLod(tRefl, ruv - vec2(0.0, 0.06), lod + 2.0).rgb) * 0.12;
          refl = min(ddSafe(mr), vec3(2.5));
        }
` : ''}        vec4 zn = texture2D(tZone, (p - uBox.xy) * uBox.z); float shore = (0.5 - zn.r) * 48.0; // metres out from the quay line
        vec3 deep = ${g3(PAL.seaDeep)} * 1.3 + vec3(0.0, 0.012, 0.02) * (1.0 - smoothstep(0.0, 14.0, shore));
        vec3 c = mix(deep, refl, clamp(fres + 0.16, 0.0, 1.0));
        float sd = max(dot(Rr, HSUN), 0.0);
        c += ${g3(PAL.sunLight)} * (pow(sd, 260.0) * 6.0 + pow(sd, 22.0) * 0.35);
        { vec3 Rs = normalize(vec3(Rr.x, Rr.y * 0.2, Rr.z)), Ss = normalize(vec3(HSUN.x, HSUN.y * 0.2, HSUN.z)); // the sun's road
          vec2 gp = p * 0.45 + vec2(time * 0.5, -time * 0.35), gi = floor(gp);
          float glint = step(0.7, fract(sin(dot(gi, vec2(127.1, 311.7)) + floor(time * 4.0 + fract(sin(dot(gi, vec2(12.9, 78.2))) * 43758.5) * 4.0) * 0.37) * 43758.5453));
          c += ${g3(PAL.sunLight)} * pow(max(dot(Rs, Ss), 0.0), 160.0) * (0.18 + 2.4 * glint * calm) * fres * 1.4; }
        // foam where the water laps the wall: a broken line that breathes in and out, wash behind it
        { float lap = 1.3 + 0.9 * sin(time * 0.8 + p.x * 0.11 + p.y * 0.13);
          float foam = (1.0 - smoothstep(lap, lap + 2.4, shore)) * smoothstep(0.4, 0.7, fo + 0.25 * (1.0 - smoothstep(0.0, 1.5, shore))) * smoothstep(-7.0, -3.0, shore);
          c = mix(c, (hbrAmb(vec3(0.0, 1.0, 0.0)) * 1.6 + 0.05) * vec3(0.9, 0.92, 1.0), clamp(foam, 0.0, 1.0) * 0.55 * (1.0 - smoothstep(40.0, 160.0, dist))); }
        gl_FragColor = vec4(ddSafe(c), 1.0);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
});
}
export function rails(ctx, runs, y, { name = 'hbr-rails' } = {}) {
if (!runs.length) return null;
const pos = [], uv = [], col = [], idx = [], L = [0, 0, 0];
for (const [ax, az, bx, bz] of runs) {
const len = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / len, tz = (bz - az) / len, n = Math.max(1, Math.ceil(len / 6)), base = pos.length / 3;
for (let k = 0; k <= n; k++) for (const sd of [-1, 1]) { const x = ax + tx * len * k / n + tz * sd * 1.3, z = az + tz * len * k / n - tx * sd * 1.3; pos.push(x, y, z); uv.push(sd * 1.3, len * k / n); ctx.light(x, y, z, 0, 1, 0, L); col.push(L[0], L[1], L[2]); }
for (let k = 0; k < n; k++) { const q = base + k * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
}
const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
const mat = new THREE.ShaderMaterial({
uniforms: Object.assign(fogU(), { grain: { value: ctx.grain } }), fog: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: THREE.DoubleSide,
vertexShader: `attribute vec3 color; varying vec3 vLight; varying vec2 vUv;
      #include <fog_pars_vertex>
      void main() { vLight = color; vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
fragmentShader: `uniform sampler2D grain; varying vec3 vLight; varying vec2 vUv;${SAFE}${FILTER_GLSL}
      #include <fog_pars_fragment>
      void main() {
        float fx = max(fwidth(vUv.x), 1e-4), fy = max(fwidth(vUv.y), 1e-4), gr = texture2D(grain, vUv * 0.3).g;
        float rail = ddSpan(abs(abs(vUv.x) - 0.75), 0.0, 0.045, fx), sl = ddPulse(vUv.y / 0.65, 0.0, 0.36, fy / 0.65) * ddSpan(abs(vUv.x), 0.0, 1.2, fx), bed = ddSpan(abs(vUv.x), 0.0, 1.3, fx) * (1.0 - smoothstep(1.0, 1.3, abs(vUv.x)));
        vec3 c = mix(vec3(0.1, 0.09, 0.1) * (0.6 + 0.8 * gr), vec3(0.16, 0.12, 0.1), sl); c = mix(c, vec3(0.42, 0.42, 0.47), rail);
        gl_FragColor = vec4(ddSafe(c * vLight * 1.2), max(rail, max(sl * 0.9, bed * 0.75)));
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
});
const m = new THREE.Mesh(g, mat); m.name = name; m.renderOrder = 1; m.userData.mirror = 0; ctx.root.add(m); (ctx.layers.kit ||= []).push(m); ctx.noReflect.push(m);
return m;
}
export function signAtlas(ctx) {
const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
g.fillStyle = '#000'; g.fillRect(0, 0, 512, 256); g.lineCap = 'round'; g.lineJoin = 'round';
const tube = (draw) => { for (const [w, a] of [[14, 0.25], [7, 0.6], [3, 1]]) { g.lineWidth = w; g.strokeStyle = `rgba(255,255,255,${a})`; draw(); } };
const at = (k) => [(k % 4) * 128 + 64, Math.floor(k / 4) * 128 + 64];
{ const [x, y] = at(0); tube(() => { g.beginPath(); g.moveTo(x + 38, y); g.quadraticCurveTo(x, y - 34, x - 24, y); g.quadraticCurveTo(x, y + 34, x + 38, y); g.moveTo(x - 24, y); g.lineTo(x - 44, y - 20); g.lineTo(x - 44, y + 20); g.closePath(); g.stroke(); g.beginPath(); g.arc(x + 20, y - 5, 2, 0, 7); g.stroke(); }); }
{ const [x, y] = at(1); tube(() => { g.beginPath(); g.arc(x, y - 34, 8, 0, 7); g.moveTo(x, y - 26); g.lineTo(x, y + 38); g.moveTo(x - 20, y - 12); g.lineTo(x + 20, y - 12); g.moveTo(x - 36, y + 8); g.quadraticCurveTo(x - 30, y + 40, x, y + 38); g.quadraticCurveTo(x + 30, y + 40, x + 36, y + 8); g.stroke(); }); }
{ const [x, y] = at(2); tube(() => { g.beginPath(); g.ellipse(x, y + 6, 26, 17, 0, 0, 7); g.stroke(); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * 20, y - 6); g.quadraticCurveTo(x + s * 44, y - 20, x + s * 34, y - 40); g.moveTo(x + s * 34, y - 40); g.lineTo(x + s * 24, y - 30); g.moveTo(x + s * 26, y + 12); g.lineTo(x + s * 44, y + 22); g.moveTo(x + s * 20, y + 20); g.lineTo(x + s * 34, y + 36); g.stroke(); } }); }
{ const [x, y] = at(3); tube(() => { for (let r = 0; r < 3; r++) { g.beginPath(); for (let i = 0; i <= 20; i++) { const px = x - 46 + i * 4.6, py = y - 22 + r * 22 + Math.sin(i * 0.7) * 8; if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.stroke(); } }); }
{ const [x, y] = at(4); tube(() => { g.beginPath(); g.arc(x, y, 28, 0, 7); g.stroke(); g.beginPath(); g.arc(x, y, 8, 0, 7); g.stroke(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.beginPath(); g.moveTo(x + Math.cos(a) * 8, y + Math.sin(a) * 8); g.lineTo(x + Math.cos(a) * 44, y + Math.sin(a) * 44); g.stroke(); } }); }
{ const [x, y] = at(5); tube(() => { g.beginPath(); g.moveTo(x - 16, y + 44); g.lineTo(x - 9, y - 14); g.lineTo(x + 9, y - 14); g.lineTo(x + 16, y + 44); g.closePath(); g.moveTo(x - 13, y - 14); g.lineTo(x - 13, y - 30); g.lineTo(x + 13, y - 30); g.lineTo(x + 13, y - 14); g.moveTo(x - 16, y - 30); g.lineTo(x, y - 44); g.lineTo(x + 16, y - 30); g.moveTo(x + 18, y - 24); g.lineTo(x + 46, y - 34); g.moveTo(x + 18, y - 20); g.lineTo(x + 46, y - 12); g.moveTo(x - 12, y + 10); g.lineTo(x + 12, y + 10); g.stroke(); }); }
{ const [x, y] = at(6); tube(() => { g.beginPath(); g.arc(x, y, 30, -0.4, Math.PI * 1.25); g.stroke(); g.beginPath(); g.arc(x, y, 16, -0.2, Math.PI * 1.1); g.stroke(); g.beginPath(); g.moveTo(x + 27, y - 12); g.lineTo(x + 44, y - 36); g.moveTo(x + 27, y - 12); g.lineTo(x + 46, y - 20); g.moveTo(x - 21, y - 21); g.lineTo(x - 34, y - 40); g.lineTo(x - 22, y - 44); g.stroke(); }); }
{ const [x, y] = at(7); tube(() => { g.beginPath(); g.arc(x, y - 36, 7, 0, 7); g.moveTo(x, y - 29); g.lineTo(x, y + 14); g.arc(x - 16, y + 14, 16, 0, Math.PI); g.lineTo(x - 32, y + 2); g.moveTo(x - 32, y + 2); g.lineTo(x - 40, y + 12); g.moveTo(x - 32, y + 2); g.lineTo(x - 24, y + 12); g.stroke(); }); }
const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; ctx.disposables.push(t);
ctx._signAtlas = t; return t;
}

