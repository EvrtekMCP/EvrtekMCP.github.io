// DEGEN DRIFT: the city kit (11-30, ruling 54: "the windows of the buildings suffer from some flickering... can we
// uplift the graphics again on all the scenery?"). Shared pieces any region can build with:
//   facadeMaterial  the buildings' shader. Windows are drawn from the building's own shape, filtered analytically: every
//                   edge is a box-filtered pulse (the exact share of a pixel a window covers), each window's own light
//                   (an integer hash of its cell, so it cannot change from pixel to pixel) fades to the facade's
//                   average as a window nears a pixel, so nothing is left to shimmer. With detail 1 the windows are
//                   set back in the wall (the reveal shows at an angle), each lit one has a room behind it that moves
//                   with the eye (a box the view ray is cast into), the glass mirrors the sky at a grazing look, and a
//                   face can carry a shopfront along the street with a lit fascia over it.
// Nothing here is a texture or a download.
import * as THREE from '../../vendor/three/three.module.min.js?v=1.1.0-t3';
import { SAFE } from '../glsafe.js?v=1.1.0-t3';
import { PAL } from '../look.js?v=1.1.0-t3';

const g3 = (c) => `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`;
const f = (n, d = 3) => Number(n).toFixed(d);

// GLSL both the facades and the road use: the share of the span w round x that lies inside [a, b], for a pulse that
// repeats every 1 (pulse) and for one alone (span). Exact for a box filter, so it never aliases, and it settles to the
// pulse's own share (b - a) as the span grows past a period.
export const FILTER_GLSL = `
float ddPulse(float x, float a, float b, float w) { b = max(b, a); float x0 = fract(x) - 0.5 * w, x1 = x0 + w; return ((floor(x1) - floor(x0)) * (b - a) + clamp(fract(x1), a, b) - clamp(fract(x0), a, b)) / w; }
float ddSpan(float x, float a, float b, float w) { return clamp((min(x + 0.5 * w, b) - max(x - 0.5 * w, a)) / w, 0.0, 1.0); }
`;

// opts: floor, bay (metres, the defaults for a building that names none), dark (an unlit window), the three window
// lights, detail (0 flat windows, 1 recessed with rooms), fit (whole bays between corner piers and whole floors between
// the plinth and the parapet; false keeps 0.1.21's grid, anchored on the face's middle), sun (the world's)
export function facadeMaterial({ dark = 0.08, warm = '#ffc27a', cool = '#8ff0ff', pink = '#ff5fb0', detail = 0, fit = false, sun, uDetail = { value: 1 } } = {}) {
  const wc = new THREE.Color(warm), cc = new THREE.Color(cool), pc = new THREE.Color(pink), D = detail > 0;
  const sky = PAL.horizonSun.clone().multiplyScalar(0.5), zen = PAL.sky.clone().multiplyScalar(0.55), street = PAL.fog.clone().multiplyScalar(0.5);
  return new THREE.ShaderMaterial({
    uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), { uDetail }), fog: true,
    vertexShader: `attribute float aLit; attribute float aSeed; attribute vec4 aWin; attribute vec4 aShop;
      flat varying vec3 vScale; flat varying vec3 vN; flat varying vec2 vPar; flat varying vec4 vWin; flat varying vec4 vShop; flat varying vec3 vCol;
      varying vec3 vLocal; varying vec3 vView;
      #include <fog_pars_vertex>
      void main() {
        vec3 sx = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        vScale = sx; vLocal = position * sx; vN = normal; vPar = vec2(aLit, aSeed); vWin = aWin; vShop = aShop; vCol = instanceColor;
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0); vec3 dv = wp.xyz - cameraPosition;
        vView = vec3(dot(dv, instanceMatrix[0].xyz) / sx.x, dot(dv, instanceMatrix[1].xyz) / sx.y, dot(dv, instanceMatrix[2].xyz) / sx.z);
        vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform float uDetail;
      flat varying vec3 vScale; flat varying vec3 vN; flat varying vec2 vPar; flat varying vec4 vWin; flat varying vec4 vShop; flat varying vec3 vCol;
      varying vec3 vLocal; varying vec3 vView;${SAFE}${FILTER_GLSL}
      #include <fog_pars_fragment>
      const vec3 SUNH = normalize(vec3(${f(sun.x)}, 0.0, ${f(sun.z)} + 1e-5));
      const vec3 WARM = ${g3(wc)}; const vec3 COOL = ${g3(cc)}; const vec3 PINK = ${g3(pc)};
      // a window's own two numbers: an integer hash of its cell and its building (exact, the same in every pixel of it)
      vec2 cellRnd(vec2 cell, float seed) {
        uint h = uint(int(cell.x) + 8192) * 0x9E3779B1u ^ uint(int(cell.y) + 8192) * 0x85EBCA77u ^ uint(int(seed * 8.0) + 77) * 0xC2B2AE3Du;
        h ^= h >> 15; h *= 0x2C1B3C6Du; h ^= h >> 12; h *= 0x297A2D39u; h ^= h >> 15;
        return vec2(float(h & 0xFFFFu), float(h >> 16)) / 65535.0;
      }
      vec3 winHue(float r) { return r < 0.03 ? PINK : r < 0.1 ? COOL : WARM; }
      // a room behind the glass: the view ray from o (metres in the cell, on the glass) cast into a box bw x fh x dp deep
      float roomIn(vec3 o, vec3 rd, float bw, float fh, float dp, float rnd, float shopK) {
        float rx = abs(rd.x) < 1e-4 ? 1e-4 : rd.x, ry = abs(rd.y) < 1e-4 ? 1e-4 : rd.y;
        float tx = ((rx > 0.0 ? bw : 0.0) - o.x) / rx, ty = ((ry > 0.0 ? fh : 0.0) - o.y) / ry, tz = dp / rd.z, t = min(tx, min(ty, tz));
        vec3 p = o + vec3(rx, ry, rd.z) * t; vec2 q = p.xy / vec2(bw, fh); float it;
        if (tz <= t) {
          // the back wall: a door or a cabinet and a picture rail; in a shop, shelves of stock
          float door = step(abs(q.x - (0.25 + 0.5 * fract(rnd * 7.0))), 0.13) * step(q.y, 0.7);
          float gap = step(0.16, fract(q.y * 4.0)) * step(0.07, fract(q.x * 7.0)); // boards and uprights between the goods
          float shelves = mix(0.22, 0.3 + 0.95 * fract(sin(floor(q.x * 7.0) * 12.9 + floor(q.y * 4.0) * 7.3 + rnd * 40.0) * 43.7), gap);
          it = mix(0.98 - 0.42 * door - 0.1 * step(0.84, q.y), shelves, shopK);
        } else if (ty <= t) it = ry > 0.0 ? mix(1.05 + 0.5 * step(abs(q.x - 0.5), 0.22) * step(abs(p.z / dp - 0.45), 0.3), 0.8 + 0.6 * step(0.5, fract(p.z / dp * 3.0)), shopK) : mix(0.5, 0.24, shopK);
        else it = mix(0.74, 0.4 + 0.34 * step(0.5, fract(p.z / dp * 2.0 + 0.25)) * step(0.28, q.y) * step(q.y, 0.82), shopK);
        return min(it * (1.0 - 0.45 * p.z / dp), 1.3);
      }
      void main() {
        vec3 an = abs(vN), col;
        if (an.y > 0.5) col = vCol * 0.55;
        else {
          bool xf = an.x > 0.5;
          float u = xf ? vLocal.z : vLocal.x, faceW = xf ? vScale.z : vScale.x, H = vScale.y, sgn = xf ? sign(vN.x) : sign(vN.z);
          float faceId = xf ? (sgn > 0.0 ? 0.0 : 1.0) : (sgn > 0.0 ? 2.0 : 3.0), lit = vPar.x;
          col = vCol * (0.6 + 0.4 * max(0.0, dot(normalize(vec3(vN.x, 0.0, vN.z)), SUNH)));
${fit ? `          float shop = step(abs(vShop.x - faceId), 0.5), pier = min(0.9, faceW * 0.08);
          float y0 = vShop.x < -1.5 ? 0.5 : mix(2.6, 5.3, shop), nf = max(1.0, floor((H - 1.3 - y0) / vWin.y)), fh = vWin.y, y1 = y0 + nf * fh;
          float nb = max(1.0, floor((faceW - 2.0 * pier) / vWin.x + 0.5)), bw = (faceW - 2.0 * pier) / nb, uA = -0.5 * faceW + pier, uB = -uA;
          vec2 c = vec2((u - uA) / bw, (vLocal.y - y0) / fh);
` : `          float bw = vWin.x, fh = vWin.y, y0 = 2.5, y1 = H - 1.2, uA = -1e4, uB = 1e4, shop = 0.0;
          vec2 c = vec2(u / bw, vLocal.y / fh);
`}          vec2 fw = max(fwidth(c), vec2(1e-3));
          float grid = ddSpan(u, uA, uB, fw.x * bw) * ddSpan(vLocal.y, y0, y1, fw.y * fh);
          vec2 wa = 0.5 - 0.5 * vWin.zw, wb = 0.5 + 0.5 * vWin.zw;
          // each window's light: its own while it is a few pixels across, the facade's average as it nears one
          vec2 kf = smoothstep(0.3, 0.8, fw); float far = max(kf.x, kf.y);
          vec2 rn = cellRnd(floor(c), vPar.y + faceId * 0.37);
          vec3 avg = PINK * min(lit, 0.03) + COOL * clamp(lit - 0.03, 0.0, 0.07) + WARM * max(lit - 0.1, 0.0);
          vec3 light = mix(winHue(rn.x) * (0.75 + 0.5 * rn.y) * step(rn.x, lit), avg, far);
          float P = ddPulse(c.x, wa.x, wb.x, fw.x) * ddPulse(c.y, wa.y, wb.y, fw.y) * grid;
          // a slab line every floor
          col *= 1.0 - 0.25 * ddPulse(c.y, 0.0, 0.06, fw.y);${fit ? ' col *= 1.0 - 0.09 * ddPulse(c.x, 0.0, 0.03, fw.x) * grid; // and a joint between the bays' : ''}
${D ? `          // the glass sits back in the wall: at an angle the reveal hides part of it (still an exact share of the pixel)
          vec3 rd = vec3(xf ? vView.z : vView.x, vView.y, max(-sgn * (xf ? vView.x : vView.z), 1e-3));
          vec2 sl = rd.xy / rd.z * 0.24 / vec2(bw, fh) * uDetail;
          vec2 ga = wa + max(-sl, 0.0), gb = max(wb - max(sl, 0.0), ga);
          float G = ddPulse(c.x, ga.x, gb.x, fw.x) * ddPulse(c.y, ga.y, gb.y, fw.y) * grid;
          // the room behind it, while a window is tens of pixels across (its average, 0.72, beyond)
          float nearK = (1.0 - smoothstep(0.035, 0.11, max(fw.x, fw.y))) * uDetail, room = 0.72;
          if (nearK > 0.0) {
            vec2 fg = clamp(fract(c) + sl, wa, wb);
            float it = roomIn(vec3(fg.x * bw, fg.y * fh, 0.0), rd, bw, fh, 3.2 + 3.0 * rn.y, rn.y, 0.0);
            // a blind part way down some of them
            float drop = fract(rn.y * 13.0) < 0.4 ? fract(rn.y * 29.0) * 0.65 : 0.0;
            it = mix(it, 0.78, step(wb.y - drop * (wb.y - wa.y), fg.y));
            room = mix(room, it, nearK);
          }
          vec3 vd = normalize(vView); float cosv = clamp(-(xf ? vd.x : vd.z) * sgn, 0.0, 1.0), fres = 0.03 + 0.97 * pow(1.0 - cosv, 5.0);
          vec3 rr = reflect(vd, vN);
          vec3 env = mix(${g3(street)}, mix(${g3(sky)}, ${g3(zen)}, smoothstep(0.0, 0.5, rr.y)), smoothstep(-0.12, 0.04, rr.y));
          vec3 glassC = vec3(${f(dark)}) + light * room * 1.25 + env * fres * 0.9 * uDetail;
          col = col * (1.0 - P) + (col * 0.42 + light * 0.22) * (P - G) + glassC * G;
${fit ? `          if (shop > 0.5) {
            // the shopfront along the street: wide glazed bays with the shop behind them, a lit fascia over it
            float ns = max(1.0, floor((faceW - 2.0 * pier) / 3.6 + 0.5)), sb = (faceW - 2.0 * pier) / ns, s0 = 0.75, s1 = 3.75;
            vec2 cS = vec2((u - uA) / sb, (vLocal.y - s0) / (s1 - s0)), fS = max(fwidth(cS), vec2(1e-3));
            float inU = ddSpan(u, uA, uB, fS.x * sb);
            vec2 sS = rd.xy / rd.z * 0.18 / vec2(sb, s1 - s0) * uDetail, a2 = vec2(0.05, 0.0) + max(-sS, 0.0), b2 = max(vec2(0.95, 1.0) - max(sS, 0.0), a2);
            float PS = ddPulse(cS.x, 0.05, 0.95, fS.x) * ddSpan(cS.y, 0.0, 1.0, fS.y) * inU;
            float GS = ddPulse(cS.x, a2.x, b2.x, fS.x) * ddSpan(cS.y, a2.y, b2.y, fS.y) * inU;
            float nS = (1.0 - smoothstep(0.03, 0.1, max(fS.x, fS.y))) * uDetail, it = 0.56;
            if (nS > 0.0) { vec2 fg = clamp(vec2(fract(cS.x), cS.y) + sS, vec2(0.05, 0.0), vec2(0.95, 1.0)); it = mix(it, roomIn(vec3(fg.x * sb, fg.y * (s1 - s0), 0.0), rd, sb, s1 - s0, 6.5, rn.y, 1.0) * mix(0.4, 1.0, smoothstep(0.1, 0.15, fg.y)), nS); } // (a dark plinth along the window's foot)
            vec3 shopL = mix(vec3(1.0, 0.7, 0.4), vShop.yzw, 0.14) * 0.85;
            col = col * (1.0 - PS) + (col * 0.42 + shopL * 0.2) * (PS - GS) + (shopL * it + env * fres * 0.5) * GS;
            float fa = ddSpan(vLocal.y, s1 + 0.25, s1 + 0.95, fS.y * (s1 - s0)) * ddSpan(u, uA + 0.3, uB - 0.3, fS.x * sb);
            col = mix(col, vShop.yzw * 1.35, fa);
          }
` : ''}` : `          col = mix(col, vec3(${f(dark)}) + light, P);
`}        }
        gl_FragColor = vec4(ddSafe(col), 1.0);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
