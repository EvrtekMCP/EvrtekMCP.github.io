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
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import { SAFE } from '../glsafe.js?v=1.2.8';
import { PAL } from '../look.js?v=1.2.8';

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
export function facadeMaterial({ photo = null, grain = null, hues = [0.03, 0.1], dark = 0.08, warm = '#ffc27a', cool = '#8ff0ff', pink = '#ff5fb0', detail = 0, fit = false, sun, uDetail = { value: 1 } } = {}) {
  const wc = new THREE.Color(warm), cc = new THREE.Color(cool), pc = new THREE.Color(pink), D = detail > 0;
  const sky = PAL.horizonSun.clone().multiplyScalar(0.5), zen = PAL.sky.clone().multiplyScalar(0.55), street = PAL.fog.clone().multiplyScalar(0.5);
  // 12-01: photo textures (phototex.js), six wall materials by slot: 0 brick, 1 render, 2 concrete, 3 old stone, 4 factory
  // wall, 5 layered concrete. Each is off (uPon 0, nothing sampled) until its set has loaded; then the photo is detail
  // on the building's own colour (divided by its mean, so the night's palette holds) and its normals give the wall relief.
  const PU = {};
  if (photo) {
    const on = { value: [0, 0, 0, 0, 0, 0] }, mean = { value: photo.map(() => new THREE.Vector3(0.22, 0.22, 0.22)) }; PU.uPon = on; PU.uPmean = mean;
    photo.forEach((s, i) => { PU['tPd' + i] = { value: s.diff }; PU['tPn' + i] = { value: s.nor }; s.ready.then((ok) => { if (ok) { on.value[i] = 1; mean.value[i].copy(s.mean.value); } }); });
  }
  return new THREE.ShaderMaterial({
    defines: photo ? { DD_PHOTO: 1 } : {},
    uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), { uDetail, tGrain: { value: grain } }, PU), fog: true,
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
    fragmentShader: `uniform float uDetail; uniform sampler2D tGrain;
#ifdef DD_PHOTO
      uniform sampler2D tPd0; uniform sampler2D tPd1; uniform sampler2D tPd2; uniform sampler2D tPd3; uniform sampler2D tPd4; uniform sampler2D tPd5;
      uniform sampler2D tPn0; uniform sampler2D tPn1; uniform sampler2D tPn2; uniform sampler2D tPn3; uniform sampler2D tPn4; uniform sampler2D tPn5;
      uniform float uPon[6]; uniform vec3 uPmean[6];
#endif
      flat varying vec3 vScale; flat varying vec3 vN; flat varying vec2 vPar; flat varying vec4 vWin; flat varying vec4 vShop; flat varying vec3 vCol;
      varying vec3 vLocal; varying vec3 vView;${SAFE}${FILTER_GLSL}
      #include <fog_pars_fragment>
      const vec3 SUNH = normalize(vec3(${f(sun.x)}, 0.0, ${f(sun.z)} + 1e-5));
      const vec3 WARM = ${g3(wc)}; const vec3 COOL = ${g3(cc)}; const vec3 PINK = ${g3(pc)}; const float HP = ${f(hues[0])}; const float HC = ${f(hues[1])};
      // a window's own two numbers: an integer hash of its cell and its building (exact, the same in every pixel of it)
      vec2 cellRnd(vec2 cell, float seed) {
        uint h = uint(int(cell.x) + 8192) * 0x9E3779B1u ^ uint(int(cell.y) + 8192) * 0x85EBCA77u ^ uint(int(seed * 8.0) + 77) * 0xC2B2AE3Du;
        h ^= h >> 15; h *= 0x2C1B3C6Du; h ^= h >> 12; h *= 0x297A2D39u; h ^= h >> 15;
        return vec2(float(h & 0xFFFFu), float(h >> 16)) / 65535.0;
      }
      vec3 winHue(float r) { return r < HP ? PINK : r < HC ? COOL : WARM; }
      // a room behind the glass: the view ray from o (metres in the cell, on the glass) cast into a box bw x fh x dp deep
      float roomIn(vec3 o, vec3 rd, float bw, float fh, float dp, float rnd, float shopK, out vec3 hit) {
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
        hit = vec3(q, tz <= t ? 1.0 : 0.0);
        return min(it * (1.0 - 0.45 * p.z / dp), 1.3);
      }
      // someone standing a little way in from the glass (metres in the cell: m), dark against the room
      float figure(vec2 m) { float body = step(abs(m.x), 0.25 * (1.0 - 0.55 * smoothstep(1.22, 1.5, m.y))) * step(m.y, 1.5); return max(body, step(length(m - vec2(0.0, 1.62)), 0.135)); }
      void main() {
        vec3 an = abs(vN), col;
        if (an.y > 0.5) col = vCol * 0.55;
        else {
          bool xf = an.x > 0.5;
          float u = xf ? vLocal.z : vLocal.x, faceW = xf ? vScale.z : vScale.x, H = vScale.y, sgn = xf ? sign(vN.x) : sign(vN.z);
          float faceId = xf ? (sgn > 0.0 ? 0.0 : 1.0) : (sgn > 0.0 ? 2.0 : 3.0), matK = floor(vPar.x * 0.1 + 0.001), lit = vPar.x - matK * 10.0;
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
          vec3 avg = PINK * min(lit, HP) + COOL * clamp(lit - HP, 0.0, HC - HP) + WARM * max(lit - HC, 0.0);
          vec3 light = mix(winHue(rn.x) * (0.75 + 0.5 * rn.y) * step(rn.x, lit), avg, far);
          float P = ddPulse(c.x, wa.x, wb.x, fw.x) * ddPulse(c.y, wa.y, wb.y, fw.y) * grid;
${fit && D ? `          { float fu = fw.x * bw, fy = fw.y * fh, kind = matK > 0.5 ? (matK < 1.5 || (matK > 5.5 && matK < 6.5) ? 0.1 : matK < 2.5 || (matK > 4.5 && matK < 5.5) ? 0.9 : 0.5) : fract(vPar.y * 0.137);
            float st = texture2D(tGrain, vec2(u * 0.09, vLocal.y * 0.016)).g; // rain streaks down the wall, heavy on bare concrete
            float pOn = 0.0; vec3 pD = vec3(1.0); vec2 pN = vec2(0.0);
#ifdef DD_PHOTO
            { float slot = matK > 0.5 ? (matK < 1.5 ? 0.0 : matK < 2.5 ? 1.0 : matK < 3.5 ? -1.0 : matK < 4.5 ? 2.0 : matK < 5.5 ? 3.0 : matK < 6.5 ? 4.0 : 5.0) : (kind < 0.42 && vWin.w < 0.7 ? 0.0 : kind > 0.72 ? 1.0 : -1.0);
              vec2 puv = vec2(u, vLocal.y) / (slot < 0.5 ? 2.0 : 3.0), gx = dFdx(puv), gy = dFdy(puv); vec4 pd = vec4(1.0), pn = vec4(0.5, 0.5, 1.0, 1.0); int si = int(slot + 0.5);
              if (slot > -0.5 && uPon[si] > 0.0) {
                if (si == 0) { pd = textureGrad(tPd0, puv, gx, gy); pn = textureGrad(tPn0, puv, gx, gy); } else if (si == 1) { pd = textureGrad(tPd1, puv, gx, gy); pn = textureGrad(tPn1, puv, gx, gy); } else if (si == 2) { pd = textureGrad(tPd2, puv, gx, gy); pn = textureGrad(tPn2, puv, gx, gy); } else if (si == 3) { pd = textureGrad(tPd3, puv, gx, gy); pn = textureGrad(tPn3, puv, gx, gy); } else if (si == 4) { pd = textureGrad(tPd4, puv, gx, gy); pn = textureGrad(tPn4, puv, gx, gy); } else if (si == 5) { pd = textureGrad(tPd5, puv, gx, gy); pn = textureGrad(tPn5, puv, gx, gy); }
                pOn = 1.0; pD = pd.rgb / uPmean[si]; pN = pn.xy * 2.0 - 1.0; } }
#endif
            col *= (0.86 + 0.14 * smoothstep(0.0, 14.0, vLocal.y)) * mix((matK > 3.5 && matK < 4.5) || matK > 6.5 ? 0.7 + 0.55 * st : 0.9 + 0.2 * st, 1.0, pOn * 0.7);
            col *= mix(vec3(1.0), clamp(pD, 0.0, 2.2), pOn * 0.85) * (1.0 + 0.5 * pOn * dot(pN, vec2(-0.5, 0.7))); // the photo, and light from up and to the left across its relief
            if (kind < 0.42 && (vWin.w < 0.7 || matK > 0.5)) { float row = vLocal.y / 0.3, bx = u / 0.62 + 0.5 * mod(floor(row), 2.0);
              float mortar = 1.0 - ddPulse(row, 0.12, 1.0, fy / 0.3) * ddPulse(bx, 0.07, 1.0, fu / 0.62), nearB = 1.0 - smoothstep(0.02, 0.09, max(fu, fy));
              col *= mix((1.0 - 0.2 * mortar) * (1.0 + 0.16 * nearB * (fract(sin(floor(row) * 7.7 + floor(bx) * 13.1) * 43.7) - 0.5)), 1.0, pOn) * vec3(1.12, 0.96, 0.92); } // (the drawn courses give way to the photo's)
            else if (kind > 0.72) col *= 1.0 - 0.1 * (1.0 - pOn) * max(1.0 - ddPulse(u / 1.6, 0.03, 1.0, fu / 1.6), 1.0 - ddPulse(vLocal.y / 3.2, 0.02, 1.0, fy / 3.2)); }
` : ''}          // a slab line every floor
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
            vec3 hit; vec3 o3 = vec3(fg.x * bw, fg.y * fh, 0.0);
            float it = roomIn(o3, rd, bw, fh, 3.2 + 3.0 * rn.y, rn.y, 0.0, hit);
            // someone at home in one lit window in four, a plant on the sill of one in five
            vec2 pf = o3.xy + rd.xy / rd.z * 0.7;
            if (fract(rn.y * 37.0) < 0.26) it *= 1.0 - 0.78 * figure(vec2(pf.x - bw * (0.3 + 0.4 * fract(rn.y * 71.0)), pf.y));
            if (fract(rn.y * 53.0) < 0.2) { vec2 pl = (o3.xy + rd.xy / rd.z * 0.15 - vec2(bw * (0.2 + 0.6 * fract(rn.y * 91.0)), wa.y * fh + 0.22)) / vec2(0.26, 0.3); it *= 1.0 - 0.7 * step(dot(pl, pl), 1.0); }
            // a blind part way down some of them
            float drop = fract(rn.y * 13.0) < 0.4 ? fract(rn.y * 29.0) * 0.65 : 0.0;
            it = mix(it, 0.78, step(wb.y - drop * (wb.y - wa.y), fg.y));
            room = mix(room, it, nearK);
          }
          vec3 vd = normalize(vView); float cosv = clamp(-(xf ? vd.x : vd.z) * sgn, 0.0, 1.0), fres = 0.03 + 0.97 * pow(1.0 - cosv, 5.0);
          vec3 rr = reflect(vd, vN); rr.xy += (rn - 0.5) * 0.24 * (1.0 - far); // each pane sits a little out of true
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
            // the shop's own light (its sign's colour), its stock in every colour on the shelves, a counter, people in it
            vec3 shopL = mix(vec3(1.0, 0.74, 0.46), vShop.yzw, 0.62) * 0.95, stock = shopL;
            if (nS > 0.0) {
              vec2 fg = clamp(vec2(fract(cS.x), cS.y) + sS, vec2(0.05, 0.0), vec2(0.95, 1.0)); vec3 hit; vec3 o3 = vec3(fg.x * sb, fg.y * (s1 - s0), 0.0);
              float bay = floor(cS.x), rs = fract(sin(bay * 17.3 + vPar.y) * 43.7), ir = roomIn(o3, rd, sb, s1 - s0, 6.5, rs, 1.0, hit);
              vec2 cellS = floor(hit.xy * vec2(7.0, 4.0)); float hs = fract(sin(cellS.x * 12.9 + cellS.y * 7.3 + rs * 40.0) * 43.7);
              vec3 goods = 0.55 + 0.45 * cos(6.2832 * (hs + vec3(0.0, 0.33, 0.67)));
              stock = mix(shopL, mix(shopL, goods, 0.75), hit.z * step(0.16, fract(hit.y * 4.0)) * step(0.07, fract(hit.x * 7.0)) * nS);
              vec2 pf = o3.xy + rd.xy / rd.z * 1.1; // a counter across the back third, one or two people this side of it
              ir *= 1.0 - 0.6 * step(abs(pf.y - 0.55), 0.5) * step(abs(pf.x - sb * (0.3 + 0.4 * rs)), sb * 0.2) * step(0.45, rs);
              ir *= 1.0 - 0.8 * figure(vec2(pf.x - sb * (0.22 + 0.5 * fract(rs * 7.0)), pf.y)) * step(fract(rs * 3.0), 0.7);
              ir *= 1.0 - 0.8 * figure(vec2(pf.x - sb * (0.7 - 0.4 * fract(rs * 13.0)), pf.y * 1.06)) * step(fract(rs * 5.0), 0.4);
              it = mix(it, ir * mix(0.4, 1.0, smoothstep(0.1, 0.15, fg.y)), nS); // (a dark plinth along the window's foot)
            }
            col = col * (1.0 - PS) + (col * 0.42 + shopL * 0.2) * (PS - GS) + (stock * it + env * fres * 0.5) * GS;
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
