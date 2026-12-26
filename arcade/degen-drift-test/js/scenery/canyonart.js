
import * as THREE from '../../vendor/three/three.module.min.js?v=1.4.2-smooth1';
import { SAFE } from '../glsafe.js?v=1.4.2-smooth1';
import { FILTER_GLSL } from './city.js?v=1.4.2-smooth1';
import { photoSet } from './phototex.js?v=1.4.2-smooth1';
import { sweep } from '../sweep.js?v=1.4.2-smooth1';
const CLIFF = sweep('cliffs'), TURN = 'mat2(0.857, 0.515, -0.515, 0.857)';
import { MIST, rng } from './alpineart.js?v=1.4.2-smooth1';
const g3 = (c) => `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`;
const C = (h) => new THREE.Color(h);
const f = (n, d = 4) => Number(n).toFixed(d);
const fogU = () => THREE.UniformsUtils.clone(THREE.UniformsLib.fog);
export { rng, g3, f, fogU };
export const COL = { sand: C('#d6a06c'), pave: C('#70443a'), mud: C('#dcb890'), gravel: C('#80605a'), brush: C('#3c3a24'), top: C('#c48a5c') };
export const COLUMN = [
[-20, '#6b2f2a', 0.2, 0.7, 0.3],
[4, '#9a4630', 0.25, 0.6, 0.35],
[9, '#d08a5c', 0.85, 1.6, 0.2],
[22, '#8e3a2c', 0.3, 0.5, 0.35],
[66, '#c2552b', 1.0, 7.0, 0.14],
[74, '#6e2c30', 0.15, 0.35, 0.4],
[81, '#dcae7e', 0.95, 2.2, 0.18],
[104, '#8a4a5e', 0.2, 0.5, 0.45],
[146, '#a83a24', 1.0, 9.0, 0.12],
[160, '#b66a48', 0.5, 1.2, 0.3],
[208, '#e6c49a', 0.9, 5.0, 0.16],
];
export const Y0 = -48, Y1 = 208, ROWS = 1024, DIP = [0.011, -0.006];
let _col = null;
export function column() {
if (_col) return _col;
const R = rng(1869), data = new Uint8Array(4 * ROWS * 4), hard = new Float32Array(ROWS), rgb = new Float32Array(ROWS * 3), c = new THREE.Color(), dy = (Y1 - Y0) / ROWS;
let row = 0;
for (let u = 0; u < COLUMN.length; u++) {
const [top, hex, hd, bed, vr] = COLUMN[u], end = Math.min(ROWS, Math.round((top - Y0) / dy));
while (row < end) {
const n = Math.max(1, Math.round(bed * (0.45 + R() * 1.3) / dy)), odd = R(), lite = 1 + (R() - 0.5) * 2 * vr;
const h = odd < 0.12 && hd < 0.5 ? 0.9 : odd > 0.9 && hd > 0.7 ? 0.3 : Math.min(1, Math.max(0, hd + (R() - 0.5) * 0.3));
c.set(hex).convertLinearToSRGB(); const k = lite * (h > hd + 0.3 ? 1.22 : h < hd - 0.3 ? 0.72 : 1), warm = (R() - 0.5) * 0.08;
for (let q = 0; q < n && row < end; q++, row++) {
const part = q === 0 ? 0.7 : 1;
hard[row] = h; rgb.set([c.r * k * part * (1 + warm), c.g * k * part, c.b * k * part * (1 - warm)].map((v) => Math.min(1, Math.max(0, v))), row * 3);
}
}
}
for (let y = 0; y < ROWS; y++) for (let x = 0; x < 4; x++) { const o = (y * 4 + x) * 4; data[o] = rgb[y * 3] * 255; data[o + 1] = rgb[y * 3 + 1] * 255; data[o + 2] = rgb[y * 3 + 2] * 255; data[o + 3] = hard[y] * 255; }
const tex = new THREE.DataTexture(data, 4, ROWS, THREE.RGBAFormat); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.ClampToEdgeWrapping;
tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
const at = (y) => Math.min(ROWS - 1, Math.max(0, Math.floor((y - Y0) / dy)));
_col = { tex, hard: (y) => hard[at(y)], rgb: (y) => { const k = at(y) * 3; return c.setRGB(rgb[k], rgb[k + 1], rgb[k + 2]).convertSRGBToLinear().clone(); }, dy };
return _col;
}
export const bedY = (x, y, z) => y + x * DIP[0] + z * DIP[1];
const STRATA = `
uniform sampler2D tStrata;
float strataY(vec3 w, float n) { return w.y + (n - 0.5) * 5.0 + dot(w.xz, vec2(${f(DIP[0])}, ${f(DIP[1])})); }
vec4 strata(float y) { return texture2D(tStrata, vec2(0.5, (y - (${f(Y0, 1)})) / ${f(Y1 - Y0, 1)})); }
`;
export function terrainMaterial(ctx, A, { hi = true } = {}) {
const sun = ctx.sun, sh = new THREE.Vector2(sun.x, sun.z).normalize(), sz = { tier: ctx.tier }, S = column();
const PC = photoSet('cliff_side', sz), PG = hi ? photoSet('gravel_floor_02', sz) : PC, PR = hi ? photoSet('aerial_rocks_02', sz) : PC;
const uPA = { value: new THREE.Vector3() }; ctx.onFrame.push(() => uPA.value.set(hi ? PG.on.value : 0, hi ? PR.on.value : 0, PC.on.value));
const rim = ctx.PAL.horizonSun.clone().multiplyScalar(0.55);
return new THREE.ShaderMaterial({
uniforms: Object.assign(fogU(), { grain: { value: ctx.grain }, time: ctx.uTime, tStrata: { value: S.tex }, uFloor: ctx.uFloor, tG: { value: PG.diff }, tGN: { value: PG.nor }, tR: { value: PR.diff }, tC: { value: PC.diff }, tCN: { value: PC.nor }, uMG: PG.mean, uMR: PR.mean, uMC: PC.mean, uPA }), fog: true,
vertexShader: `attribute vec3 color; attribute vec3 aG; attribute vec2 aB; varying vec3 vLight; varying vec3 vN; varying vec3 vW; varying vec3 vG; varying vec2 vB;
      #include <fog_pars_vertex>
      void main() { vLight = color; vN = normal; vG = aG; vB = aB; vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
fragmentShader: `uniform sampler2D grain; uniform sampler2D tG; uniform sampler2D tGN; uniform sampler2D tR; uniform sampler2D tC; uniform sampler2D tCN; uniform vec3 uMG; uniform vec3 uMR; uniform vec3 uMC; uniform vec3 uPA; uniform float time; uniform float uFloor;
      varying vec3 vLight; varying vec3 vN; varying vec3 vW; varying vec3 vG; varying vec2 vB;${SAFE}${STRATA}
      #include <fog_pars_fragment>
      ${MIST(A, hi)}
      const vec2 LH = vec2(${f(sh.x)}, ${f(sh.y)});
${hi ? `      // dried mud: the cracks between plates (the edges of cells), no thinner than a pixel
      float cracks(vec2 p) { vec2 q = p * 0.62, i = floor(q), fr = fract(q); float d1 = 8.0, d2 = 8.0;
        for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) { vec2 g = vec2(float(a), float(b)), o = fract(sin(vec2(dot(i + g, vec2(127.1, 311.7)), dot(i + g, vec2(269.5, 183.3)))) * 43758.5453); float d = length(g + o - fr); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
        float e = d2 - d1, w = fwidth(e) * 1.2 + 0.035; return (1.0 - smoothstep(0.0, w, e)) * clamp(0.11 / w, 0.0, 1.0); }` : ''}
      void main() {
        vec3 N = normalize(vN); vec2 p = vW.xz; float dist = length(vW - cameraPosition);
        float n0 = texture2D(grain, p * 0.0021).g, n1 = texture2D(grain, p * 0.0113).g, n2 = texture2D(grain, p * 0.061 + 0.37).g; vec4 fg = texture2D(grain, p * 0.47);
        float nearK = 1.0 - smoothstep(70.0, 240.0, dist); fg = mix(vec4(0.5), fg, nearK);
        float slope = 1.0 - N.y + (n2 - 0.5) * 0.07, edge = vG.y, wash = vG.z, veg = vB.x, talus = vB.y;
        // the beds, read by height; far off and low over the hot ground the air bends them (heat shimmer)
        float sy = strataY(vW, n0);
${hi ? `        sy += sin(vW.x * 0.83 + time * 6.7) * sin(vW.z * 0.71 - time * 5.1) * 0.55 * smoothstep(90.0, 280.0, dist) * (1.0 - smoothstep(3.0, 26.0, vW.y - uFloor));` : ''}
        vec4 st = strata(sy); float hard = st.a;
        // rock shows where the land is steep; the soft beds weather back to slopes of their own rubble
        float rockK = smoothstep(0.2 - 0.07 * hard, 0.36 - 0.12 * hard, slope);
        vec2 tg = normalize(vec2(-N.z, N.x) + vec2(1e-4, 0.0)); float hx = ${CLIFF ? '(abs(N.x) > abs(N.z) * 1.07 ? vW.z : vW.x)' : 'dot(p, tg)'};
        vec3 rock = st.rgb * (0.66 + 0.68 * fg.r);
        // desert varnish: dark streaks down the hard faces
        rock *= 1.0 - 0.42 * smoothstep(0.52, 0.8, ${hi ? CLIFF ? 'texture2D(grain, vec2(hx * 0.0173 + (n1 - 0.5) * 0.12, vW.y * 0.0021 + n0 * 0.3)).g' : 'texture2D(grain, vec2(hx * 0.05, vW.y * 0.0045 + 0.3)).g' : 'n2'}) * smoothstep(0.4, 0.9, hard);
${hi ? `        { float jn = texture2D(grain, ${CLIFF ? 'vec2(hx * 0.041 + n1 * 0.4 + n2 * 0.05, vW.y * 0.0047 + n0)' : 'vec2(hx * 0.11 + n1 * 0.2, vW.y * 0.012)'}).g, jw = fwidth(jn) * 1.2 + 0.004; rock *= 1.0 - 0.3 * (1.0 - smoothstep(0.0, jw, abs(jn - 0.5))) * hard * clamp(0.012 / jw, 0.0, 1.0); } // joints (gone as they near a pixel across: far off they crawled)` : ''}
        float relief = 1.0, pRelief = 1.0;
        if (uPA.z > 0.5) { ${CLIFF ? `vec2 cw = vec2((n1 - 0.5) * 0.9 + (n2 - 0.5) * 0.1, (n0 - 0.5) * 0.3 + (n1 - 0.5) * 0.04), ca = vec2(hx, vW.y) * 0.11 + cw, cb = vec2(-hx, vW.y) * 0.041 + cw * 0.6 + 0.37; // 12-25: moved along the wall, hardly up it: the beds stay level
          ${hi ? 'float ck = smoothstep(0.42, 0.58, texture2D(grain, vec2(hx * 0.0127, vW.y * 0.019) + n0).g); vec3 cc = mix(texture2D(tC, ca).rgb, texture2D(tC, cb).rgb, ck);' : 'vec3 cc = texture2D(tC, n2 + (n1 - 0.5) * 0.7 > 0.47 ? cb : ca).rgb;'}` : 'vec2 cq = vec2(hx, vW.y) * 0.11; vec3 cc = texture2D(tC, cq).rgb;'}
          rock *= mix(vec3(1.0), clamp(cc / uMC, 0.0, 2.2), ${CLIFF ? 'mix(0.8, 0.45, smoothstep(110.0, 340.0, dist))' : '0.8'});${hi ? ` ${CLIFF ? 'vec3 cn = texture2D(tCN, ca).rgb, cm = texture2D(tCN, cb).rgb; cm.x = 1.0 - cm.x; cn = mix(cn, cm, ck);' : 'vec3 cn = texture2D(tCN, cq).rgb;'} relief = clamp(1.0 + ((cn.x - 0.5) * dot(tg, LH) + (cn.y - 0.5) * 0.6) * 2.4, 0.35, 1.8);` : ''} }
        // the floor: sand, a pavement of dark gravel where the wind has taken the sand, ripples; it is made of the beds
        // it lies on, so it takes their colour
        float pav = smoothstep(0.45, 0.62, n2 * 0.6 + n1 * 0.5 + (fg.g - 0.5) * 0.3);
        vec3 fl = mix(${g3(COL.sand)} * (0.8 + 0.4 * n1), ${g3(COL.pave)} * (0.6 + 0.8 * fg.r), pav * 0.7);
${hi ? `        fl *= 1.0 + 0.08 * sin(dot(p, vec2(0.8, 0.6)) * 4.6 + n2 * 11.0) * (1.0 - pav) * nearK;` : ''}
        fl = mix(fl, vec3(0.9, 0.68, 0.47), smoothstep(0.5, 0.72, n1 + (n2 - 0.5) * 0.4) * 0.5 * (1.0 - pav)); // pale drifts of sand
        fl = mix(fl, st.rgb * 1.2, 0.2) * (0.7 + 0.6 * fg.r);
${hi ? `        fl *= 1.0 - 0.4 * smoothstep(0.64, 0.72, texture2D(grain, p * 0.031 + 0.11).r) * nearK * (0.4 + 0.6 * pav); // stones lying on it` : ''}
        if (uPA.x > ${hi ? '0.5' : '2.0'}) { vec2 gq = p * 0.21; fl *= mix(vec3(1.0), clamp(${hi ? 'mix(texture2D(tG, gq).rgb, texture2D(tG, gq * 0.23 + 0.4).rgb, 0.4)' : 'texture2D(tG, gq).rgb'} / uMG, 0.0, 2.2), 0.8);${hi ? ' vec3 gn = texture2D(tGN, gq).rgb; pRelief = clamp(1.0 + ((gn.x - 0.5) * LH.x + (gn.y - 0.5) * LH.y) * 2.4, 0.4, 1.7);' : ''} }
        // a wash: a bed of pale mud dried into plates, sand along its edges
        { ${hi ? 'float cr = cracks(p);' : 'float cr = (1.0 - smoothstep(0.0, fwidth(n2) * 1.1 + 0.006, abs(n2 - 0.5))) * nearK;'}
          vec3 mud = ${g3(COL.mud)} * (0.8 + 0.35 * n2) * (1.0 - 0.6 * cr * smoothstep(0.5, 0.75, wash));
          fl = mix(fl, mud, smoothstep(0.3, 0.7, wash + (n2 - 0.5) * 0.3)); }
        // rubble: the cliffs' own debris against their feet and down the slopes of the soft beds
${hi ? `        vec3 rub = mix(st.rgb, strata(sy + 16.0).rgb, 0.5) * (0.5 + 0.9 * fg.r * fg.g + 0.25 * n2);
        if (uPA.y > 0.5) rub *= mix(vec3(1.0), clamp(texture2D(tR, p * 0.27 + 0.2).rgb / uMR, 0.0, 2.2), 0.85);` : `        vec3 rub = st.rgb * 1.12 * (0.5 + 0.9 * fg.r * fg.g + 0.25 * n2);`}
        vec3 alb = mix(fl * pRelief, rub, max(talus, smoothstep(0.1, 0.2, slope)) * (1.0 - rockK));
        alb = mix(alb, rock * relief, rockK);
        // the shoulder: graded gravel out to a few metres from the wall
        alb = mix(alb, ${g3(COL.gravel)} * (0.5 + 0.9 * fg.r), (1.0 - smoothstep(1.2, 4.0 + 2.0 * n2, edge)) * 0.85);
        // far brush: where the plant cards stop the floor is flecked with scrub
        float brush = veg * smoothstep(${f(A.far * 0.75, 1)}, ${f(A.far * 1.15, 1)}, edge) * (1.0 - rockK);
        alb = mix(alb, ${g3(COL.brush)} * (0.6 + 0.8 * fg.g), brush * smoothstep(0.6, 0.78, ${hi ? 'texture2D(grain, vec2(p.x * 0.158 - p.y * 0.105, p.x * 0.105 + p.y * 0.158) + n2 * 0.5).g' : 'n2 * 0.5 + fg.g * 0.5'}) * (1.0 - 0.5 * smoothstep(260.0, 620.0, dist)));
        // relief: the land's small shapes lit from the low sun's side
${hi ? `        float b2 = texture2D(grain, (p + LH * 1.5) * 0.061 + 0.37).g, bf = texture2D(grain, (p + LH * 0.22) * 0.47).g;
        float rl = 1.0 + (n2 - b2) * 2.2 * (0.35 + 0.65 * nearK) + (fg.g - mix(0.5, bf, nearK)) * 1.4;` : `        float rl = 0.86 + 0.3 * n2;`}
        vec3 col = alb * vLight * clamp(rl, 0.35, 1.9);
        // the low sun along the edges of the rock that faces it
        vec3 V = normalize(cameraPosition - vW);
        col += ${g3(rim)} * pow(1.0 - max(dot(N, V), 0.0), 3.0) * max(dot(normalize(N.xz + vec2(1e-4)), LH), 0.0) * rockK * min(1.0, dot(vLight, vec3(0.6))) * alb * 2.0;
        col = mix(col, ALP_MIST, alpMist(vW, dist));
        gl_FragColor = vec4(ddSafe(col), 1.0);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
});
}
export function rockMaterial(ctx, A, { hi = true, photo = 'rock_face_03' } = {}) {
const PS = photoSet(photo, { tier: ctx.tier }), S = column(), sunH = new THREE.Vector2(ctx.sun.x, ctx.sun.z).normalize(), rim = ctx.PAL.horizonSun.clone().multiplyScalar(0.5);
return new THREE.ShaderMaterial({
uniforms: Object.assign(fogU(), { grain: { value: ctx.grain }, time: ctx.uTime, tStrata: { value: S.tex }, tP: { value: PS.diff }, tPN: { value: PS.nor }, uPhoto: PS.on, uMP: PS.mean }), fog: true,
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
fragmentShader: `uniform sampler2D grain; uniform sampler2D tP; uniform sampler2D tPN; uniform float uPhoto; uniform vec3 uMP; uniform float time; varying vec3 vC; varying vec3 vW; varying vec3 vN; varying vec2 vUv; varying vec2 vR;${SAFE}${FILTER_GLSL}${STRATA}
      #include <fog_pars_fragment>
      ${MIST(A, hi)}
      void main() {
        vec3 N = normalize(vN); vec2 tg = normalize(vec2(-N.z, N.x) + vec2(1e-4, 0.0));
        float hx = ${CLIFF ? '(abs(N.x) > abs(N.z) * 1.07 ? vW.z : vW.x)' : 'dot(vW.xz, tg)'} + vR.y * 3.0; vec2 q = vec2(hx, vW.y);
        float n0 = texture2D(grain, vW.xz * 0.0021).g, n1 = texture2D(grain, q * 0.031).g; vec4 fg = texture2D(grain, q * 0.83);
        #ifdef USE_INSTANCING
        vec4 st = strata(8.0 + fract(vR.y * 0.37) * 66.0); float lip = 0.0, hard = 0.6;
        #else
        float sy = strataY(vW, n0) + (n1 - 0.5) * 0.6; vec4 st = strata(sy); float hard = st.a;
        // a hard bed standing over a softer one throws a line of shade under its lip
        float lip = smoothstep(0.15, 0.5, strata(sy + 0.75).a - hard);
        #endif
        vec3 rock = st.rgb * (0.62 + 0.75 * fg.r) * (1.0 - 0.4 * lip);
        // desert varnish down the hard faces
        rock *= 1.0 - 0.45 * smoothstep(0.5, 0.78, ${hi ? CLIFF ? 'texture2D(grain, vec2(hx * 0.0191 + (n1 - 0.5) * 0.1, vW.y * 0.0023 + n0 * 0.3)).g' : 'texture2D(grain, vec2(hx * 0.06, vW.y * 0.005 + 0.3)).g' : 'n1'}) * smoothstep(0.45, 0.9, hard) * step(N.y, 0.5);
${hi ? `        { vec2 q2 = vec2(q.x * 0.96 + q.y * 0.28, q.y * 0.96 - q.x * 0.28); float cn = texture2D(grain, ${CLIFF ? 'q2 * vec2(0.047, 0.0071) + 0.5 + n1 * 0.21 + n0' : 'q2 * vec2(0.085, 0.022) + 0.5 + n1 * 0.12'}).g, cw = fwidth(cn) * 1.1 + 0.003; rock *= 1.0 - 0.34 * (1.0 - smoothstep(0.0, cw, abs(cn - 0.5))) * step(N.y, 0.6) * (0.3 + 0.7 * hard) * clamp(0.01 / cw, 0.0, 1.0); } // joints (gone as they near a pixel across)
` : ''}        if (uPhoto > 0.5) { // the photographed stone as detail on the bed's own colour, from the three sides, its relief lit from the sun's side
          vec3 w3 = pow(abs(N), vec3(4.0)); w3 /= w3.x + w3.y + w3.z; vec2 ux = vW.zy * 0.2 + vR.y, uy = vW.xz * 0.2, uz = vW.xy * 0.2 + vR.y;${CLIFF ? ` vec2 cw = vec2(n1 - 0.5, fract(n1 * 3.7 + n0) - 0.5) * vec2(0.45, 0.12); ux += cw; uz += cw;${hi ? '' : ` if (n1 + (n0 - 0.5) * 0.6 > 0.48) { ux = ${TURN} * ux * 0.31; uz = ${TURN} * uz * 0.31; }`}` : ''}
          vec3 pd = ${hi ? 'texture2D(tP, ux).rgb * w3.x + texture2D(tP, uy).rgb * w3.y + texture2D(tP, uz).rgb * w3.z' : 'texture2D(tP, w3.y > 0.5 ? uy : (w3.x > w3.z ? ux : uz)).rgb'};
${hi ? `          vec3 pn = texture2D(tPN, ux).rgb * w3.x + texture2D(tPN, uy).rgb * w3.y + texture2D(tPN, uz).rgb * w3.z;
          ${CLIFF ? `ux = ${TURN} * ux; uz = ${TURN} * uz; ` : ''}pd = mix(pd, texture2D(tP, ux * 0.27 + 0.31).rgb * w3.x + texture2D(tP, uy * 0.27 + 0.31).rgb * w3.y + texture2D(tP, uz * 0.27 + 0.31).rgb * w3.z, ${CLIFF ? 'mix(0.4, 0.8, smoothstep(40.0, 150.0, length(vW - cameraPosition)))' : '0.4'});
          rock *= clamp(1.0 + ((pn.x - 0.5) * dot(tg, vec2(${f(sunH.x)}, ${f(sunH.y)})) + (pn.y - 0.5) * 0.7) * 2.0, 0.4, 1.7);
` : ''}          rock *= mix(vec3(1.0), clamp(pd / uMP, 0.0, 2.2), 0.8);
        }
        if (vR.x > 0.5) { // a road cut: the half-pipes of the drill holes it was blasted along, low down, on some stretches
          float u = vUv.x, fu = max(fwidth(u), 1e-3), low = (1.0 - smoothstep(3.0, 5.0, vUv.y)) * step(0.5, textureLod(grain, vec2(floor(u / 23.0) * 0.119 + 0.41, 0.23), 0.0).g);
          rock = rock * (1.0 - 0.4 * ddPulse(u / 1.35, 0.0, 0.1, fu / 1.35) * low) + st.rgb * 0.22 * ddPulse(u / 1.35, 0.1, 0.16, fu / 1.35) * low;
        }
        // what faces up: sand and rubble lying on the ledges and the tops
        rock = mix(rock, mix(${g3(COL.top)}, st.rgb * 1.3, 0.5) * (0.55 + 0.7 * fg.r), smoothstep(0.55, 0.85, N.y + (fg.g - 0.5) * 0.3) * 0.8);
        vec3 col = rock * vC;
        // the low sun along the edges that face it
        vec3 V = normalize(cameraPosition - vW);
        col += ${g3(rim)} * pow(1.0 - abs(dot(N, V)), 2.5) * (0.25 + 0.75 * max(dot(normalize(N.xz + vec2(1e-4)), vec2(${f(sunH.x)}, ${f(sunH.y)})), 0.0)) * min(1.0, dot(vC, vec3(0.6))) * rock * 2.2;
        col = mix(col, ALP_MIST, alpMist(vW, length(vW - cameraPosition)));
        gl_FragColor = vec4(ddSafe(col), 1.0);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
});
}
export function cactusMaterial(ctx, A) {
const sun = ctx.sun.clone().normalize(), rim = ctx.PAL.horizonSun.clone().multiplyScalar(0.34);
return new THREE.ShaderMaterial({
uniforms: Object.assign(fogU(), { grain: { value: ctx.grain }, time: ctx.uTime }), fog: true,
vertexShader: `varying vec3 vC; varying vec3 vW; varying vec3 vN; varying vec2 vUv;
      #include <fog_pars_vertex>
      void main() { vC = instanceColor; vUv = uv; vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0); vW = wp.xyz; vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
        vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
fragmentShader: `uniform sampler2D grain; uniform float time; varying vec3 vC; varying vec3 vW; varying vec3 vN; varying vec2 vUv;${SAFE}
      #include <fog_pars_fragment>
      ${MIST(A, false)}
      void main() {
        vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
        // the ribs: each a ridge with a shaded groove beside it, spines pale along the ridge
        float rb = abs(fract(vUv.x * 14.0) - 0.5) * 2.0, fw = fwidth(vUv.x * 14.0), rib = mix(0.74, smoothstep(0.0, 0.9, rb), clamp(0.5 / max(fw, 1e-3), 0.0, 1.0));
        float g = texture2D(grain, vec2(vUv.x * 3.0, vW.y * 0.35)).g;
        vec3 alb = mix(vec3(0.035, 0.085, 0.05), vec3(0.105, 0.21, 0.1), rib) * (0.7 + 0.6 * g);
        alb = mix(alb, vec3(0.5, 0.46, 0.34), (1.0 - smoothstep(0.0, 0.16, rb)) * 0.35 * step(0.5, fract(vW.y * 7.0)) * clamp(0.3 / max(fw, 1e-3), 0.0, 1.0) * clamp(0.3 / max(fwidth(vW.y * 7.0), 1e-3), 0.0, 1.0)); // spines
        alb = mix(alb, vec3(0.22, 0.15, 0.1), (1.0 - smoothstep(0.1, 0.9, vUv.y)) * 0.6 * g); // the scarred, woody foot
        float ndl = dot(N, vec3(${f(sun.x)}, ${f(sun.y)}, ${f(sun.z)}));
        vec3 col = alb * vC * (0.5 + 0.75 * smoothstep(-0.3, 0.8, ndl));
        col += ${g3(rim)} * pow(1.0 - max(dot(N, V), 0.0), 3.0) * (0.3 + 0.7 * max(ndl, 0.0)) * min(1.0, dot(vC, vec3(0.6)));
        col = mix(col, ALP_MIST, alpMist(vW, length(vW - cameraPosition)));
        gl_FragColor = vec4(ddSafe(col), 1.0);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
});
}

