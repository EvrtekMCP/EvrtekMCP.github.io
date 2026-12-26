
import * as THREE from '../../vendor/three/three.module.min.js?v=1.4.2-smooth1';
let made = null;
export function stones(size = 512) {
if (made && made.image.width >= size) return made; if (made) made.dispose();
const N = Math.round(size / 5), P = new Float32Array(N * N * 4); let s = 77; const R = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
for (let k = 0; k < N * N; k++) { P[k * 4] = R(); P[k * 4 + 1] = R(); P[k * 4 + 2] = 0.3 + 0.7 * R(); P[k * 4 + 3] = R(); }
const H = new Float32Array(size * size), D = new Uint8Array(size * size * 4), c = size / N;
for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
const gx = x / c, gy = y / c, cx = Math.floor(gx), cy = Math.floor(gy); let h = 0, gl = 0;
for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const q = (((cy + j + N) % N) * N + (cx + i + N) % N) * 4, dx = cx + i + P[q] - gx, dy = cy + j + P[q + 1] - gy, r = 0.26 + P[q + 2] * 0.5, d = 1 - (dx * dx + dy * dy) / (r * r); if (d > 0) { const v = Math.sqrt(d) * (0.45 + 0.55 * P[q + 2]); if (v > h) { h = v; gl = P[q + 3] > 0.93 ? d : 0; } } }
H[y * size + x] = h; D[(y * size + x) * 4 + 3] = Math.round(gl * 255);
}
for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
const o = (y * size + x) * 4, gx = H[y * size + (x + 1) % size] - H[y * size + (x + size - 1) % size], gy = H[((y + 1) % size) * size + x] - H[((y + size - 1) % size) * size + x];
D[o] = Math.round(H[y * size + x] * 255); D[o + 1] = Math.max(0, Math.min(255, Math.round(127.5 - gx * 150))); D[o + 2] = Math.max(0, Math.min(255, Math.round(127.5 - gy * 150)));
}
const t = new THREE.DataTexture(D, size, size, THREE.RGBAFormat, THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
return (made = t);
}
const v = (hex) => { const c = new THREE.Color(hex); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
const W = {
harbour: { stone: 0.8, dry: 0.7, edge: ['#8f8792', 0.42, 1.5], own: `
          { float jy = ddPulse(vUv.y / 8.0, 0.0, 0.007, fwy / 8.0) + ddSpan(vUv.x, 1.62, 1.68, fwx) * 0.7; alb *= 1.0 - 0.5 * min(jy, 1.0) * skOn; // the apron's joints, tarred
            float slab = fract(sin(floor(vUv.y / 8.0) * 47.3 + step(1.65, vUv.x) * 11.7) * 43758.5); alb *= 0.9 + 0.2 * slab; }` },
canyon: { stone: 1.0, dry: 0.8, edge: ['#b06a3e', 0.6, 1.4, 0.6], own: '' },
mountain: { stone: 0.95, dry: 0.7, edge: ['#2c2a22', 0.6, 1.5], own: `
          { float damp = smoothstep(0.5, 0.68, bl.g); alb *= 1.0 - 0.28 * damp; skWet = damp * 0.6; }` },
neon: { stone: 0.45, dry: 0.5, edge: ['#0c0a12', 0.5, 0.9], own: `
          { float ly = ddPulse((vUv.y + 5.0) / 10.0, 0.0, 0.3, fwy / 10.0) * (1.0 - smoothstep(0.02, 0.3, vWear.y)), lx = ddSpan(ax - vHalf * 0.52, -0.055, 0.055, fwx); alb = mix(alb, vec3(0.62, 0.6, 0.7) * (0.7 + 0.4 * gr.r), lx * ly * 0.55 * skOn);
            float mc = floor(vUv.y / 47.0), mr = fract(sin(mc * 12.9898) * 43758.5); vec2 mq = vec2(vUv.x - (mr - 0.5) * vHalf * 1.2, fract(vUv.y / 47.0) * 47.0 - 9.0 - mr * 20.0); float md = length(mq), mw = fwidth(md) + 0.01;
            float lid = 1.0 - smoothstep(0.42 - mw, 0.42 + mw, md), rim = 1.0 - smoothstep(0.03, 0.03 + mw, abs(md - 0.44)); alb = mix(alb, vec3(0.05, 0.048, 0.06) * (0.75 + 0.6 * ddPulse(mq.x / 0.12, 0.0, 0.5, fwx / 0.12)), lid * 0.8); alb = mix(alb, vec3(0.16, 0.15, 0.18), rim * 0.6); }` },
summit: { stone: 0.9, dry: 1.3, edge: ['#a3aed2', 0.62, 1.9], own: '', top: `
          { float fr = smoothstep(0.42, 0.66, bl.g * 0.6 + st.g * 0.4 + 0.12 * (gr.r - 0.6)) * (1.0 - tyre) * (1.0 - 0.85 * polish) * step(ax, vHalf + 0.6); alb = mix(alb, vec3(0.42, 0.47, 0.66) * skLid * (0.7 + 0.5 * sk.r), fr * 0.17); }` },
caldera: { stone: 1.05, dry: 0.6, edge: ['#443c42', 0.85, 2.2], own: '' },
starway: { stone: 0.0, dry: 0.0, edge: null, own: `
          { float row = floor(vUv.y / 4.0), px = vUv.x / 2.1 + 0.5 * mod(row, 2.0), id = fract(sin(dot(vec2(floor(px), row), vec2(12.9898, 78.233))) * 43758.5453);
            float sx = ddPulse(px, 0.0, 0.014, fwx / 2.1), sy = ddPulse(vUv.y / 4.0, 0.0, 0.0075, fwy / 4.0), hx = ddPulse(px, 0.014, 0.03, fwx / 2.1), hy = ddPulse(vUv.y / 4.0, 0.0075, 0.016, fwy / 4.0);
            vec2 bq = vec2(min(fract(px), 1.0 - fract(px)) * 2.1 - 0.16, min(fract(vUv.y / 4.0), 1.0 - fract(vUv.y / 4.0)) * 4.0 - 0.16); float bd = length(bq), bw = fwidth(bd) + 0.004, bolt = 1.0 - smoothstep(0.035 - min(bw, 0.03), 0.035 + bw, bd); bolt *= 1.0 - smoothstep(0.02, 0.06, fwy);
            alb *= (0.82 + 0.34 * id) * (0.92 + 0.16 * st.g); alb = mix(alb, alb * 1.9 + 0.012, max(hx, hy) * 0.7); alb *= 1.0 - 0.72 * max(sx, sy); alb = mix(alb, alb * 1.7 + 0.01, bolt * 0.8); skPlate = id; }`, lit: `
          { float sd = ddPulse(vUv.y / 8.0, 0.0, 0.055, fwy / 8.0) * ddSpan(ax - vHalf, -0.98, -0.88, fwx) * step(vKerb * vUv.x, 0.0); col += (vUv.x > 0.0 ? vec3(0.06, 0.62, 0.75) : vec3(0.75, 0.12, 0.45)) * sd * 0.9; // studs of light inside each edge, where no kerb lies
            col += vLight * (0.05 + 0.1 * skPlate) * pow(clamp(1.0 + V.y, 0.0, 1.0), 3.0); }` },
};
export function skin(region, tier, hasPhoto) {
const w = W[region]; if (!w) return null; const hi = tier >= 2, read = w.stone > 0 && !(hasPhoto && !hi), S = (n) => n.toFixed(3);
return {
tex: read ? stones(hi ? 512 : 256) : null,
pars: read ? 'uniform sampler2D tStone;' : '',
alb: `
          float skD = length(vWorld - cameraPosition), skK = (1.0 - smoothstep(9.0, 26.0, skD)) * uRoad, skOn = step(ax, vHalf) * uRoad, skWet = 0.0, skPlate = 0.0, skLid = 1.0 / (1.0 + max(max(vLight.r, vLight.g) - 0.9, 0.0) * 1.1); vec4 sk = vec4(0.45, 0.5, 0.5, 0.0);
${read ? `          sk = texture2D(tStone, vWorld.xz / ${hi ? '2.3' : '1.25'});${hi ? ' { vec4 s2 = texture2D(tStone, vWorld.zx / 6.1 + 0.37); sk.rgb = mix(sk.rgb, s2.rgb, 0.35); }' : ''}
          alb *= 1.0 + (sk.r - 0.47) * ${S(w.stone * (hi ? 1.15 : 0.8))} * skK;
` : ''}${w.own || ''}
`,
top: `${w.edge ? `
          { float in0 = ax + ((bl.g - 0.5) * 2.6 + (st.g - 0.5) * 2.2) * ${S(w.edge[3] || 1)} + (sk.r - 0.45) * 0.5 * skK; float ec = smoothstep(vHalf - ${S(w.edge[2])}, vHalf + 0.5, in0) * ${S(w.edge[1])} * uRoad;
            ec *= (1.0 - 0.6 * edge) * (1.0 - 0.7 * smoothstep(0.3, 1.4, ax - vHalf)) * (1.0 - 0.88 * step(0.5, vRun)); alb = mix(alb, ${v(w.edge[0])} * skLid * (0.7 + 0.45 * gr.r + 0.25 * (sk.r - 0.45) * skK), ec); } // what the wind leaves along the walls (thin over the white line: it stays a line; and hardly any where a corner has its painted apron: the dark strip and the stripes say where the road ends)` : ''}${w.top || ''}
`,
lit: `
${read ? `          { vec2 ln = (sk.gb - 0.5) * 2.0, vh = normalize(V.xz + vec2(1e-4)), sh = normalize(SUNV.xz + vec2(1e-4)); float fl = 1.0 - 0.55 * polish, gz = clamp(1.0 + V.y, 0.0, 1.0);
            col *= 1.0 + (dot(ln, vh) * 0.4 + dot(ln, sh) * 0.35) * ${S(w.stone * (hi ? 1 : 0.65))} * skK * fl; // each stone lit on the side toward the light, seen low
            float tip = max(-dot(ln, vh), 0.0); col += (vLight * 0.5 + ${'vec3(0.02)'}) * (sk.a * smoothstep(0.05, 0.5, tip) * 1.6 + tip * tip * 0.16) * gz * ${S(w.dry)} * skK; // and the few that glitter
            col += vLight * polish * vWear.y * gz * gz * 0.10 * uRoad; } // rubber polished into the line through a corner
` : ''}${w.lit || ''}
          col = mix(col, col * 0.86 + vLight * pow(clamp(1.0 + V.y, 0.0, 1.0), 4.0) * 0.22, skWet);
`,
};
}

