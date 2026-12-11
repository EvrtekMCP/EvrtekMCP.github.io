// RING REAPER 0.7.0: the Wake in the new look (gfx.js). A look change only: the hull, its size, its silhouette and its
// hit radius are untouched (ship.js builds it exactly as before).
//  - THE HULL: its two lit materials (slate, gunmetal) ask the material patch for hull plates (userData.gfxPanel:
//    seams, rivets, plate-by-plate tone and roughness, a bump) and a stronger rim (userData.gfxRim), so the hull reads
//    as a made thing with edges that catch the sky. Its glowing parts (cyan chines and fire, magenta edges, amber
//    beacons) ask to burn brighter (userData.gfxGlow) so the bloom finds them. The look off, the patch does nothing.
//  - THE ENGINES: a soft heat bloom on each nozzle that swells with the throttle, and a ribbon of light from each,
//    laid in the track behind the ship, so a turn bends it and a roll twists the two round each other. Cyan; amber in
//    GREED. A phone tier gets shorter ribbons.
//  - KALAKAR'S SET (art/gfx-v2, once loaded): the hull plates, lights and normals come from her box-projected hull maps
//    (gfx.js; one tile per 2.5 model units, roughness 1.0 on slate and 0.8 on gunmetal, as DIRECTION.md says), and her
//    engine flare (white core, cyan fire, magenta rim) replaces the round glow on the two flames, left white. In GREED
//    the flames keep 0.6.4's amber glow: amber is GREED's colour, and her flare is cyan.
import * as THREE from '../vendor/three/three.module.min.js?v=0.8.2';
import { GFX, ART } from './gfx.js?v=0.8.2';
import { XMAS, tailHex } from './xmas.js?v=0.8.2';

const RIB_VS = `attribute float aT; attribute float aS; varying float vT; varying float vS;
void main() { vT = aT; vS = aS; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const RIB_FS = `uniform vec3 col; uniform float op; varying float vT; varying float vS;
void main() {
  float across = 1.0 - abs(vS); across = across * across;
  float along = (1.0 - vT); along *= along;
  float a = along * (across * 0.75 + pow(across, 6.0) * 1.4);
  vec3 c = mix(col, vec3(1.0), pow(across, 8.0) * (1.0 - vT) * 0.7) * a * op;
  gl_FragColor = vec4(c, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

const MAXP = 40;
const tmpV = new THREE.Vector3(), tmpT = new THREE.Vector3(), tmpS = new THREE.Vector3(), tmpE = new THREE.Vector3();
export function shipExtras(S, glowTex, scene, tier) {
  // the hull asks the patch for plates and a rim; the glows ask to burn (set before any of them first compiles)
  for (const [key, m] of Object.entries(S.mats)) {
    if (key.endsWith('*')) m.userData.gfxGlow = key === '#ffcc33*' ? 1.5 : 1.9;
    else { m.userData.gfxPanel = 1; m.userData.gfxRim = 2.4; m.userData.gfxTile = 1 / (2.5 * 0.85); m.userData.gfxRough0 = key === '#3a4058' ? 0.8 : 1.0; }
  }
  const life = tier === 0 ? 0.07 : 0.11, width = 0.22;
  const ribbons = S.engines.map((e) => {
    const n = MAXP, pos = new Float32Array(n * 2 * 3), aT = new Float32Array(n * 2), aS = new Float32Array(n * 2), idx = [];
    for (let i = 0; i < n; i++) { aS[i * 2] = -1; aS[i * 2 + 1] = 1; if (i < n - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aT', new THREE.BufferAttribute(aT, 1).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aS', new THREE.BufferAttribute(aS, 1));
    g.setIndex(idx); g.setDrawRange(0, 0);
    const mat = new THREE.ShaderMaterial({ vertexShader: RIB_VS, fragmentShader: RIB_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { col: { value: new THREE.Color(0x53e6ff) }, op: { value: 1 } } });
    const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 2; scene.add(mesh);
    // the heat bloom on the nozzle: a second, wider glow behind the flame, on the body so it rolls with it
    const heat = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x53e6ff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
    heat.position.copy(e.local); heat.position.z += 0.05; heat.scale.setScalar(1.6 * e.size); heat.visible = false; S.body.add(heat);
    return { e, pts: [], mesh, g, mat, heat, glow: e.flame.material.map, xc: XMAS ? new THREE.Color(tailHex(e.x)) : null };
  });
  const cyan = new THREE.Color(0x53e6ff), amber = new THREE.Color(0xffcc33);
  // dt real seconds; v the track's speed (the ribbon is laid in the track, so it streams back at v); show: drawing it
  function update(dt, v, show, th, greed, cam, t) {
    for (const r of ribbons) {
      // the flame: her flare in the new look (left white), 0.6.4's glow otherwise (main.js has just set its colour)
      const flare = GFX.on && ART.flare && !greed && !r.xc; // 0.8.2: at Christmas the plain glow, so the flame takes its red or green
      r.e.flame.material.map = flare ? ART.flare : r.glow; if (flare) r.e.flame.material.color.setRGB(1, 1, 1);
      const on = GFX.on && show && S.root.visible;
      r.mesh.visible = on; r.heat.visible = GFX.on && S.root.visible;
      if (!GFX.on) { r.pts.length = 0; continue; }
      r.heat.material.color.copy(greed ? amber : r.xc || cyan); r.heat.material.opacity = 0.18 + 0.22 * th + Math.random() * 0.05;
      const hs = (1.3 + 0.9 * th) * (r.e.size || 1); r.heat.scale.set(hs, hs, 1);
      if (!on) { r.pts.length = 0; continue; }
      // age and carry what is laid; lay a new point at the nozzle
      for (const p of r.pts) { p.age += dt; p.z += v * dt; }
      while (r.pts.length && r.pts[r.pts.length - 1].age > life) r.pts.pop();
      tmpV.copy(r.e.local); S.body.localToWorld(tmpV);
      r.pts.unshift({ x: tmpV.x, y: tmpV.y, z: tmpV.z, age: 0 });
      if (r.pts.length > MAXP) r.pts.length = MAXP;
      const P = r.pts, n = P.length, pos = r.g.attributes.position.array, aT = r.g.attributes.aT.array;
      const w0 = width * (0.75 + 0.5 * th) * (r.e.size || 1);
      for (let i = 0; i < n; i++) {
        const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)];
        tmpT.set(b.x - a.x, b.y - a.y, b.z - a.z); if (tmpT.lengthSq() < 1e-8) tmpT.set(0, 0, 1);
        tmpE.set(cam.position.x - P[i].x, cam.position.y - P[i].y, cam.position.z - P[i].z);
        tmpS.crossVectors(tmpT, tmpE).normalize();
        const k = P[i].age / life, w = w0 * (1 - k * 0.6);
        pos[i * 6] = P[i].x - tmpS.x * w; pos[i * 6 + 1] = P[i].y - tmpS.y * w; pos[i * 6 + 2] = P[i].z - tmpS.z * w;
        pos[i * 6 + 3] = P[i].x + tmpS.x * w; pos[i * 6 + 4] = P[i].y + tmpS.y * w; pos[i * 6 + 5] = P[i].z + tmpS.z * w;
        aT[i * 2] = aT[i * 2 + 1] = Math.min(1, k);
      }
      r.g.setDrawRange(0, Math.max(0, n - 1) * 6);
      r.g.attributes.position.needsUpdate = true; r.g.attributes.aT.needsUpdate = true;
      r.mat.uniforms.col.value.copy(greed ? amber : r.xc || cyan).multiplyScalar(1.1 + 0.6 * th);
      r.mat.uniforms.op.value = 0.85;
    }
  }
  // shown for the loading screen's shader compile (three compiles only what is visible), so the first frame never stalls
  function warm() { const was = ribbons.map((r) => [r.mesh.visible, r.heat.visible]); for (const r of ribbons) { r.mesh.visible = r.heat.visible = true; r.g.setDrawRange(0, 6); } return () => ribbons.forEach((r, i) => { r.mesh.visible = was[i][0]; r.heat.visible = was[i][1]; }); }
  return { update, ribbons, warm };
}
