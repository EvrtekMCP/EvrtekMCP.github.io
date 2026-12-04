// DRIFTLINE region 6, Caldera (12-01, ruling 55; a first solid version, the art pass follows): a volcanic island at night. Black
// basalt and obsidian, the road walled in stone with an ember seam along its crown, lava in the cracks of the land and down
// the great cone, a lake of it under the bridges and inside the rim, steam off the vents, embers on the wind, the sea all
// round with the fire laid across it. One draw a kind of thing; the lava is drawn by shaders (no textures of its own).
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import { sstep, fbm, colorGeom, mergeGeoms } from '../world.js?v=1.2.8';
import { SAFE } from '../glsafe.js?v=1.2.8';
import * as K from './kit.js?v=1.2.8';
import * as D from './detail.js?v=1.2.8';
import * as P from './props.js?v=1.2.8';
// 12-02 (ruling 61, the scenery uplift): medium tier and up with World detail Full, the art pass takes over the land,
// the rock, the landmarks and the air (calderaland.js and its modules); the low tier and Classic stay as below
// (loaded on demand, 12-02 round 2: a first visit does not download the art pass; prepare() fetches it before a build that needs it)
let A = null;
export async function prepare(course, o = {}) { if (!A && o.detail !== 'classic' && o.tier >= 1) A = await import('./calderaland.js?v=1.2.8'); }
const art = (ctx) => !!A && A.on(ctx);

const C = (h) => new THREE.Color(h);
const EMBER = C('#ff6a1e'), HOT = C('#ffb04a');
// where the great cone stands: this way and this far from the course's middle (the sun's place: it lights the world)
const CONE = { dir: [0.62, 0.78], d: 1050, r: 560, h: 400 };

export function look(course, o = {}) {
  const base = {
    pal: {
      zenith: '#06040c', sky: '#1a0a18', horizonAway: '#34101e', horizonSun: '#ff4e16', sunCore: '#ffd08a',
      fog: '#2a0f16', fogSun: '#e0481a', skyAmb: '#5a3a4a', groundAmb: '#4a1a0c', sunLight: '#ff7a36',
      asphalt: '#34313a', line: '#ffe2c0', concrete: '#565058', rail: '#8a7a78',
      grass: '#221a1e', rock: '#332a30', sand: '#1e181c', seaDeep: '#05060f', sodium: '#ff8a3a', led: '#ffc88a',
    },
    sun: [CONE.dir[0], 0.14, CONE.dir[1]], sunK: 0.7, ambK: 0.72,
    sky: { disc: 0, bands: false, clouds: 0.5, stars: 0.6, moon: null },
    fogDensity: 0.0021,
    road: { runoff: ['#b02808', '#181216'], kerb: ['#e04a10', '#1c1618'], glare: 0.12, sunSheen: 0.26, sheen: 0.06 },
    // the smoke: a low lid of it lit from under by the fire
    skyFull: { scale: 0.17, cover: [0.44, 0.7], k: 0.9, hi: 0.8, drift: [0.004, 0.003], shadow: '#120a10', lit: '#ff5a22', rays: 0.22 },
  };
  return A && course && o.detail !== 'classic' && o.tier >= 1 ? A.lookFor(base, course) : base;
}
export function lampsFull(ctx) { if (art(ctx)) A.lampsFull(ctx); }

// the lamps are fires: a vent glowing low outside the wall every 34 m (both sides in turn), a hooded post at each hairpin
const ventsOf = (track) => { const out = []; for (let s = 18, k = 0; s < track.length; s += 34, k++) { const i = Math.floor(s / track.step) % track.n; if (track.kind[i] >= 2) continue; out.push([s, k % 2 ? 1 : -1, i]); } return out; };
export function lamps(ctx) {
  const { track, PAL } = ctx, p = [0, 0, 0], q = [0, 0, 0];
  for (const [s, side, i] of ventsOf(track)) {
    const half = track.half[i];
    track.point(s, side * (half - 0.4), q);
    ctx.lamps.push({ x: q[0], y: q[1] + 2.4, z: q[2], r: EMBER.r, g: EMBER.g, b: EMBER.b, i: 0.95, range: 19 });
  }
  for (const zn of track.zones) if (zn.peak > 1 / 45) {
    const s = zn.s0 + zn.len * zn.apexT, i = Math.floor(track.wrapS(s) / track.step) % track.n; if (track.kind[i] >= 2) continue;
    const half = track.half[i], side = -zn.side; track.point(s, side * (half + 1.8), p); track.point(s, side * (half - 0.6), q);
    const c = PAL.led; ctx.lamps.push({ x: q[0], y: q[1] + 7.4, z: q[2], r: c.r, g: c.g, b: c.b, i: 1.0, range: 20 });
    ctx.mounts.push({ x: p[0], y: p[1], z: p[2], ax: q[0] - p[0], az: q[2] - p[2], style: 'arm', color: c }); ctx.glow(q[0], q[1] + 7.65, q[2], c, 4.5);
  }
  void PAL;
}

export function terrain(ctx) {
  if (art(ctx)) return A.terrain(ctx);
  const { PAL, bbox: B, course } = ctx, sea = course.seaLevel ?? -6, cr = course.crater;
  const rx = (B.maxX - B.minX) / 2, rz = (B.maxZ - B.minZ) / 2;
  return {
    margin: 430, blend: 24, gorgeDepth: 24, moundColor: '#241c22',
    height(x, z, mem, e) {
      // rough lava land near the road, cinder cones and crags standing up out of it, falling into the sea all round
      const rough = (fbm(x * 0.022, z * 0.022) - 0.5) * 9 * sstep(4, 50, e);
      const crag = Math.max(0, fbm(x * 0.008 + 3, z * 0.008 + 7) - 0.52) * 170 * sstep(26, 110, e);
      const spire = Math.max(0, fbm(x * 0.03 + 11, z * 0.03 + 2) - 0.66) * 70 * sstep(14, 60, e);
      const out = Math.hypot((x - B.cx) / (rx + 170), (z - B.cz) / (rz + 170));
      let h = mem + rough + crag + spire;
      h = h + (sea - 26 - h) * sstep(0.82, 1.2, out);
      if (cr) { // the crater inside the rim: a wall down to the lava lake
        const d = Math.hypot(x + cr[0], z - cr[1]);
        if (d < cr[2]) h = Math.min(h, craterLevel(ctx) - 8 + 16 * sstep(cr[2] - 26, cr[2], d));
      }
      return h;
    },
    albedo(x, z, h, slope) {
      // basalt, black sand low down by the water, a rust of iron where the land is steep
      const c = PAL.grass.clone().lerp(PAL.rock, sstep(0.2, 0.55, slope)).lerp(PAL.sand, 1 - sstep(sea + 1, sea + 6, h));
      const rust = 0.12 * sstep(0.3, 0.6, slope) * fbm(x * 0.03, z * 0.03); c.r += rust * 0.5; c.g += rust * 0.12;
      return [c.r, c.g, c.b];
    },
  };
}
const craterLevel = (ctx) => ctx.bbox.minY - 13;

export function wall(ctx, kind) {
  const col = kind === 3 ? [0.16, 0.14, 0.16] : [0.2, 0.17, 0.19];
  return { prof: 'barrier', color: col, k: 1.1, strip: EMBER };
}

// ---------------------------------------------------------------- lava
// flowing lava for a flat sheet: dark plates of crust drifting apart over the glow
function lavaMaterial(ctx, { scale = 0.02, flow = [0.012, 0.004], heat = 1 } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), { time: ctx.uTime, grain: { value: ctx.grain } }), fog: true, side: THREE.DoubleSide,
    vertexShader: `varying vec3 vW;
      #include <fog_pars_vertex>
      void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform float time; uniform sampler2D grain; varying vec3 vW;${SAFE}
      #include <fog_pars_fragment>
      void main() {
        vec2 p = vW.xz * ${scale.toFixed(4)}, f = vec2(${flow[0].toFixed(4)}, ${flow[1].toFixed(4)}) * time;
        float a = texture2D(grain, p + f).g, b = texture2D(grain, p * 2.7 - f * 1.6 + a * 0.06).g, c = texture2D(grain, p * 6.3 + f * 2.2).r;
        float crust = smoothstep(0.42, 0.62, a * 0.6 + b * 0.4), crack = 1.0 - smoothstep(0.0, 0.09, abs(a * 0.6 + b * 0.4 - 0.5));
        float pulse = 0.9 + 0.1 * sin(time * 0.7 + a * 20.0);
        vec3 hot = mix(vec3(0.9, 0.1, 0.01), vec3(1.0, 0.4, 0.05), smoothstep(0.35, 0.8, 1.0 - crust)) * (0.7 + 0.5 * c) * pulse;
        vec3 col = mix(hot * 1.15, vec3(0.022, 0.008, 0.008) + vec3(0.32, 0.04, 0.008) * (0.1 + 0.3 * c), crust);
        col += vec3(1.0, 0.45, 0.1) * crack * 0.55 * pulse;
        gl_FragColor = vec4(ddSafe(col * ${heat.toFixed(2)}), 1.0);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
// the land's own cracks: veins of it glowing through the terrain, by where they are (the height field is too coarse to paint them)
// (and the lava tubes' walls, closer together and leaning with the height so they run down the bore)
function veins(ctx, name = 'terrain', tube = false) {
  const t = ctx.root.getObjectByName(name); if (!t) return;
  const m = t.material, was = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    if (was) was.call(m, sh, r); sh.uniforms.lvTime = ctx.uTime; sh.uniforms.lvGrain = { value: ctx.grain };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLv;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLv = (modelMatrix * vec4(position, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLv; uniform float lvTime; uniform sampler2D lvGrain;').replace('#include <fog_fragment>', `{
      vec2 p = ${tube ? '(vLv.xz + vLv.y * vec2(0.9, 1.4)) * 0.017' : 'vLv.xz * 0.0052'}; float w = texture2D(lvGrain, p * 1.3 + 0.17, 3.0).g, n = texture2D(lvGrain, p + (w - 0.5) * 0.12, 2.6).g, n2 = texture2D(lvGrain, p * 2.6 + 0.4, 2.6).g;
      float fw = min(fwidth(n) * 1.4, 0.05) + 0.004, v1 = 1.0 - smoothstep(0.0, fw + 0.01, abs(n - 0.5)), v2 = (1.0 - smoothstep(0.0, min(fwidth(n2) * 1.4, 0.05) + 0.008, abs(n2 - 0.52))) * 0.6;
      float where = ${tube ? 'smoothstep(0.36, 0.5, texture2D(lvGrain, p * 0.21 + 0.63, 2.0).g)' : 'smoothstep(0.47, 0.6, texture2D(lvGrain, p * 0.21 + 0.63, 2.0).g)'}, thick = 0.6 + 0.4 / (1.0 + fw * 60.0);
      float halo = 1.0 - smoothstep(0.0, 0.07, abs(n - 0.5));
      float beat = 0.82 + 0.18 * sin(lvTime * 0.9 + w * 30.0);
      vec3 lava = (mix(vec3(1.0, 0.16, 0.02), vec3(1.0, 0.5, 0.1), v1) * v1 * 1.25 + vec3(0.9, 0.16, 0.02) * v2 * 0.7) * thick + vec3(0.42, 0.05, 0.01) * halo * halo * 0.6;
      gl_FragColor.rgb += lava * where * beat;
    }
    #include <fog_fragment>`);
  };
  m.needsUpdate = true;
}

// hexagonal basalt, a clump of columns of different heights; obsidian, a fan of sharp shards
function columnsGeo() {
  const parts = [], R = K.rng(17);
  for (let k = 0; k < 9; k++) { const a = k * 2.4, r = k ? 0.55 + (k % 3) * 0.55 : 0, h = 2.2 + R() * 3.4 - r * 0.5, g = new THREE.CylinderGeometry(0.52, 0.56, h, 6).toNonIndexed(); g.computeVertexNormals(); g.rotateY(0.3); g.translate(Math.cos(a) * r, h / 2 - 0.3, Math.sin(a) * r); parts.push(colorGeom(g, new THREE.Color(0.85, 0.8, 0.85).multiplyScalar(0.7 + R() * 0.5), 1)); }
  return mergeGeoms(parts);
}
function shardsGeo() {
  const parts = [], R = K.rng(29);
  for (let k = 0; k < 6; k++) { const h = 1.2 + R() * 2.4, g = new THREE.ConeGeometry(0.24 + R() * 0.3, h, 4); g.translate(0, h / 2 - 0.25, 0); g.rotateX((R() - 0.5) * 1.1); g.rotateZ((R() - 0.5) * 1.1); g.translate((R() - 0.5) * 1.1, 0, (R() - 0.5) * 1.1); parts.push(colorGeom(g.toNonIndexed(), new THREE.Color(0.5, 0.5, 0.75).multiplyScalar(0.5 + R() * 0.9), 1)); }
  return mergeGeoms(parts);
}

export function dress(ctx) {
  const { R, track, PAL, hAt, course } = ctx, sea = course.seaLevel ?? -6, isArt = art(ctx);
  if (isArt) A.dress(ctx); // (the art pass keeps the vents below: the lamps the world baked are theirs)
  if (ctx.full && !isArt) veins(ctx);
  veins(ctx, 'tunnels', true);
  // the vents outside the walls (what the lamps above are): a ring of stones round a hot core
  const stones = [], core = [], p = [0, 0, 0];
  for (const [s, side, i] of ventsOf(track)) {
    track.point(s, side * (track.half[i] + 2.5), p); if (!ctx.clear(p[0], p[2], 0.9, 0.5)) continue;
    const y = ctx.ground(p[0], p[2], 0.9);
    core.push([p[0], y + 0.02, p[2], R() * 6, 1, null]); ctx.glow(p[0], y + 0.7, p[2], EMBER, 4.2, 0); ctx.glow(p[0], y + 0.5, p[2], HOT, 2, -0.4 - R());
    for (let k = 0; k < 5; k++) { const a = k * 1.257 + R(); stones.push([p[0] + Math.cos(a) * 0.95, p[2] + Math.sin(a) * 0.95, 0.35 + R() * 0.25, 0.9, PAL.rock.clone()]); }
    (ctx.ventSpots ||= []).push([p[0], y + 0.3, p[2]]);
  }
  K.rocks(ctx, stones, { name: 'vent-stones', seed: 61 });
  { const g = new THREE.CircleGeometry(0.72, 9); g.rotateX(-Math.PI / 2); K.many(ctx, g, core, { name: 'vents', mat: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.75, 0.16) }), r: 0.7, hangs: true }); }
  if (isArt) return; // (the rest is the art pass's: its rock, its lava, its cone)
  // rock everywhere: boulders by the walls, scree, black on black with the fire on one side
  const rk = [];
  for (let s = 0; s < track.length; s += 5) { const i = Math.floor(s / track.step) % track.n; for (const side of [1, -1]) { if (R() < 0.55) continue; const q = track.point(s, side * (track.half[i] + 3 + R() * 12)), r = 0.6 + R() * 2; if (!ctx.clear(q[0], q[2], r, 0.8) || hAt(q[0], q[2]) < sea + 1) continue; rk.push([q[0], q[2], r, 0.6 + R() * 0.5, PAL.rock.clone().multiplyScalar(0.8 + R() * 0.5)]); } }
  const scree = K.scatter(ctx, Math.round(500 * ctx.dense), (x, z) => { const e = ctx.edge(x, z); if (e > 330 || hAt(x, z) < sea + 1) return false; const r = 1.4 + R() * 6; if (!ctx.clear(x, z, r, 2)) return false; return [x, z, r, 0.8, PAL.rock.clone().multiplyScalar(0.7 + R() * 0.4)]; });
  K.rocks(ctx, rk.concat(scree), { name: 'rocks', seed: 52 });
  // basalt columns at the outside of the bends and in stands on the land; obsidian shards between
  const cols = [], sh = [];
  const put = (list, x, z, s, tint) => { if (!ctx.clear(x, z, 1.9 * s, 0.6) || hAt(x, z) < sea + 1) return; const L = [0, 0, 0]; const y = ctx.ground(x, z, 1.8 * s) - 0.4; ctx.light(x, y + 2, z, 0, 0.4, 0, L); list.push([x, y, z, R() * 6.28, s, new THREE.Color(tint * (0.5 + L[0]), tint * (0.5 + L[1]), tint * (0.5 + L[2]))]); };
  for (const zn of track.zones) for (let d = 4; d < zn.len; d += 9) { const s = zn.s0 + d, i = Math.floor(track.wrapS(s) / track.step) % track.n; if (track.kind[i] >= 2) continue; const q = track.point(s, -zn.side * (track.half[i] + 4.6 + R() * 3)); put(R() < 0.65 ? cols : sh, q[0], q[2], 0.8 + R() * 0.8, 0.2); }
  K.scatter(ctx, Math.round(150 * ctx.dense), (x, z) => { const e = ctx.edge(x, z); if (e < 5 || e > 200) return false; put(R() < 0.6 ? cols : sh, x, z, 1 + R() * 2.2, 0.2); return false; }, 1);
  K.many(ctx, columnsGeo(), cols, { name: 'basalt', r: 1.7 });
  K.many(ctx, shardsGeo(), sh, { name: 'obsidian', r: 1.2 });
  // lava under the bridges, and the lake in the crater
  for (const o of ctx.root.children) if (o.name === 'river') { o.material.dispose(); o.material = lavaMaterial(ctx, { flow: [0.02, 0.012] }); o.name = 'lava'; }
  for (const G of ctx.gorges || []) for (let k = -2; k <= 2; k++) ctx.glow(G.mx + G.ux * k * 34, G.base - G.depth + 3, G.mz + G.uz * k * 34, EMBER, 22);
  if (course.crater) {
    const [X, Z, r] = course.crater, g = new THREE.CircleGeometry(r + 6, 48); g.rotateX(-Math.PI / 2); g.translate(-X, craterLevel(ctx), Z);
    ctx.root.add(Object.assign(new THREE.Mesh(g, lavaMaterial(ctx, { scale: 0.013, heat: 1.1 })), { name: 'lava' }));
    for (let k = 0; k < 14; k++) { const a = k * 2.4, q = r * 0.25 + (k % 5) * r * 0.14; ctx.glow(-X + Math.cos(a) * q, craterLevel(ctx) + 4, Z + Math.sin(a) * q, EMBER, 26); }
  }
  // the great cone and its fire: a real mass out past the land, lava down its sides, the mouth lit
  {
    const cx = ctx.bbox.cx + CONE.dir[0] * CONE.d, cz = ctx.bbox.cz + CONE.dir[1] * CONE.d, g = new THREE.ConeGeometry(CONE.r, CONE.h, 64, 20, true), pos = g.attributes.position, aU = new Float32Array(pos.count * 2), top = 0.78;
    for (let k = 0; k < pos.count; k++) {
      let x = pos.getX(k), y = pos.getY(k) + CONE.h / 2, z = pos.getZ(k); const a = Math.atan2(x, z), u = Math.min(y / CONE.h, top), rr = CONE.r * (1 - u) * (1 - 0.35 * Math.sin(u * 3.1)) * (0.9 + 0.2 * fbm(a * 3 + 9, u * 5));
      x = Math.sin(a) * rr; z = Math.cos(a) * rr; y = u * CONE.h; pos.setXYZ(k, x, y, z);
      aU.set([a, u / top], k * 2);
    }
    g.setAttribute('aU', new THREE.BufferAttribute(aU, 2)); g.computeVertexNormals(); g.translate(cx, sea - 12, cz);
    // black rock, the fire running down it in threads that widen to the foot, the mouth white hot
    const mat = new THREE.ShaderMaterial({ uniforms: { time: ctx.uTime, grain: { value: ctx.grain } }, fog: false, side: THREE.DoubleSide,
      vertexShader: 'attribute vec2 aU; varying vec2 vU; varying vec3 vN; varying vec3 vW; void main() { vU = aU; vN = normal; vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float time; uniform sampler2D grain; varying vec2 vU; varying vec3 vN; varying vec3 vW;${SAFE}
        void main() {
          float u = clamp(vU.y, 0.0, 1.0), w = texture2D(grain, vec2(vU.x * 0.19, u * 0.35) + 0.2, 2.0).g;
          float n = texture2D(grain, vec2(vU.x * 0.32 + (w - 0.5) * 0.22, u * 0.13 + time * 0.0012), 1.6).g, n2 = texture2D(grain, vec2(vU.x * 0.75 + (w - 0.5) * 0.3, u * 0.24 + time * 0.002), 1.6).g;
          float t1 = 1.0 - smoothstep(0.0, 0.016 + 0.02 * (1.0 - u), abs(n - 0.5)), t2 = (1.0 - smoothstep(0.0, 0.012, abs(n2 - 0.5))) * smoothstep(0.35, 0.9, u) * 0.8;
          float rock = texture2D(grain, vW.xz * 0.02 + vW.y * 0.01).r, side = 0.5 + 0.5 * normalize(vN).y;
          vec3 c = vec3(0.020, 0.011, 0.014) * (0.6 + 0.9 * rock) + vec3(0.10, 0.02, 0.012) * pow(u, 3.0) * (0.4 + 0.8 * rock) + vec3(0.02, 0.006, 0.004) * side;
          vec3 hot = mix(vec3(1.0, 0.18, 0.02), vec3(1.0, 0.55, 0.14), u);
          c += hot * max(t1, t2) * (0.35 + 0.75 * u) * (0.85 + 0.15 * sin(time * 0.8 + w * 30.0)) + vec3(0.35, 0.05, 0.01) * (1.0 - smoothstep(0.0, 0.09, abs(n - 0.5))) * (0.3 + 0.5 * u);
          c += vec3(1.5, 0.62, 0.18) * smoothstep(0.965, 1.0, u);
          c = mix(c, vec3(0.42, 0.075, 0.02), 0.62 * (1.0 - u) * (1.0 - u)); // its foot lost in the haze over the water
          gl_FragColor = vec4(ddSafe(c), 1.0);
          #include <colorspace_fragment>
        }` });
    const m = new THREE.Mesh(g, mat); m.name = 'far-cone'; m.renderOrder = -1; ctx.root.add(m);
    const ty = sea - 12 + CONE.h * top;
    for (let k = 0; k < 7; k++) ctx.glow(cx + (k - 3) * 20, ty + 14 + (k % 3) * 22, cz, k % 2 ? HOT : EMBER, 150);
    ctx.conePlume = [cx, ty, cz];
  }
}

export function far(ctx) {
  // two black headlands out on the water; the cone above stands between them
  const sea = ctx.course.seaLevel ?? -6;
  return [{ r: 2300, lo: '#12060e', hi: '#2a0e18', span: 260, seg: 260, base: sea - 4, shape: (a, k) => sea - 2 + Math.pow(Math.max(0, fbm(k * 0.05, 3) - 0.3), 1.6) * 420 }];
}
export function water(ctx) { return { kind: 'sea', level: ctx.course.seaLevel ?? -6 }; }
export const shadowOpts = { reach: 50 };

// ================================================================ Full detail
export function dressFull(ctx) {
  if (art(ctx)) return A.dressFull(ctx);
  const { R2: R, track, hAt, course, PAL } = ctx, lite = ctx.lite, free = D.occupancy(ctx), sea = course.seaLevel ?? -6;
  // steam off the vents, the cone's own smoke, embers on the wind
  const vents = (ctx.ventSpots || []).filter((_, k) => k % (lite ? 5 : 2) === 0);
  D.plumes(ctx, vents.map((v) => [v[0], v[1], v[2]]), { per: lite ? 4 : 7, height: 8, speed: 0.1, size: [0.7, 4.2], wind: [1.4, 0, 0.8], tint: [0.62, 0.5, 0.48], alpha: 0.2, name: 'steam' });
  if (ctx.conePlume) D.plumes(ctx, [[...ctx.conePlume, [1.5, 0.6, 0.34]], [ctx.conePlume[0] + 60, ctx.conePlume[1], ctx.conePlume[2], [0.9, 0.36, 0.24]], [ctx.conePlume[0] - 50, ctx.conePlume[1], ctx.conePlume[2] + 30, [1.1, 0.42, 0.26]]], { per: lite ? 8 : 16, height: 420, speed: 0.016, size: [120, 420], wind: [0.8, 0, 0.3], tint: [0.5, 0.36, 0.36], alpha: 0.5, name: 'cone-smoke' });
  D.drift(ctx, { kind: 'dust', count: lite ? 90 : 240, box: [56, 10, 56], lo: -0.4, size: 0.085, wind: [1.6, 1.5, 0.9], tint: [1.6, 0.6, 0.18], colors: [[1, 1, 1], [1, 0.7, 0.4], [1.2, 0.5, 0.3]], name: 'embers' });
  // a survey camp: its mast, lights, drums and barriers; warning signs at the bends
  for (let k = 0; k < (lite ? 2 : 4); k++) {
    const sp = D.besideRoad(ctx, (x, z) => ctx.clear(x, z, 3, 1.5) && free(x, z, 3.2) && hAt(x, z) > sea + 2 && Math.abs(hAt(x + 3, z) - hAt(x - 3, z)) < 2, { reach: [4, 14], tries: 260 }); if (!sp) continue;
    free.take(sp[0], sp[1], 3.2); const ry = track.psi[sp[4]];
    D.place(ctx, 'light-tower-' + k, P.lightTower(), [[sp[0], sp[1], ry, 1, null]], { aoH: 2 });
    const y = ctx.ground(sp[0], sp[1], 0.6); ctx.addLamp({ x: sp[0], y: y + 6, z: sp[1], r: 1, g: 0.86, b: 0.66, i: 0.9, range: 24 }); ctx.glow(sp[0], y + 6.2, sp[1], [1, 0.86, 0.66], 4);
  }
  const drums = [], bars = [];
  for (let k = 0; k < (lite ? 12 : 30); k++) { const sp = D.besideRoad(ctx, (x, z) => ctx.clear(x, z, 0.8, 0.5) && free(x, z, 0.9) && hAt(x, z) > sea + 1.5, { reach: [1.2, 6], tries: 120 }); if (!sp) continue; free.take(sp[0], sp[1], 0.9); (k % 3 ? drums : bars).push([sp[0], sp[1], track.psi[sp[4]] + (R() - 0.5), 1, null]); }
  D.place(ctx, 'drums', P.drum(), drums, { aoH: 0.9 }); D.place(ctx, 'barriers', P.barrier(), bars, { aoH: 0.8 });
  const signs = { posts: [], faces: [] };
  for (const zn of track.zones) { if (zn.peak < 1 / 40 || R() < 0.4) continue; D.roadSign(ctx, zn.s0 - 36, R() < 0.5 ? 1 : -1, zn.hairpin ? 2 : zn.side > 0 ? 0 : 1, signs); }
  for (let k = 0; k < 3; k++) D.roadSign(ctx, R() * track.length, R() < 0.5 ? 1 : -1, 4, signs);
  D.place(ctx, 'sign-posts', P.signPost(), signs.posts, { audit: false, aoH: 2.4 }); D.signFaces(ctx, signs.faces);
  // the fire laid across the water
  const strk = []; for (let k = 0; k < 9; k++) strk.push([ctx.bbox.cx + CONE.dir[0] * (CONE.d - 560) + (R() - 0.5) * 260, sea, ctx.bbox.cz + CONE.dir[1] * (CONE.d - 560) + (R() - 0.5) * 260, [1.1, 0.36, 0.1], 170, 6]);
  D.streaks(ctx, strk);
  D.lampPools(ctx, { k: 0.26 });
  for (const v of ctx.ventSpots || []) ctx.pools.push([v[0], v[2], 9, 9, 0, 0.5, [EMBER.r, EMBER.g, EMBER.b]]);
  void PAL;
}
export function farFull(ctx) {
  const sea = ctx.course.seaLevel ?? -6;
  return [{ r: 2700, lo: '#1a0812', hi: '#3a1420', span: 300, seg: 220, base: sea - 4, shape: (a, k) => sea - 2 + Math.pow(Math.max(0, fbm(k * 0.04, 19) - 0.35), 1.5) * 520, haze: 1.2 }];
}
