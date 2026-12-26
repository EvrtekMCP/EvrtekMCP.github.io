
import * as THREE from '../vendor/three/three.module.min.js?v=1.4.2-smooth1';
export const COURSE_SIZE = 256, LIVE_SIZE = 128, ROOM_SIZE = 256, BUDGET_MS = 1.5;
export class Reflections {
constructor(renderer) {
this.r = renderer;
const ext = renderer.extensions;
const type = ext.has('EXT_color_buffer_half_float') || ext.has('EXT_color_buffer_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
const target = (n) => new THREE.WebGLCubeRenderTarget(n, { type, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
this.target = target;
this.course = target(COURSE_SIZE); this.live = target(LIVE_SIZE);
this.camC = new THREE.CubeCamera(0.2, 3600, this.course);
this.camL = new THREE.CubeCamera(0.2, 3600, this.live);
this.face = 0; this.primed = false; this.at = new THREE.Vector3(1e9, 0, 0);
this.mode = 'off'; this.facesPerFrame = 0; this.fallback = null; this.cpu = []; this.ema = 0; this.overT = 0; this.slowT = 0;
this.bakedFor = null; this.bakeMs = 0; this.twins = new Map(); this.sw = [];
}
twin(m) {
let t = this.twins.get(m);
if (!t) {
const u = m.uniforms; if (u) m.uniforms = {};
t = m.clone();
if (u) { m.uniforms = u; t.uniforms = u; }
t.onBeforeCompile = m.onBeforeCompile; this.twins.set(m, t);
}
return t;
}
swapIn(scene) {
scene.traverseVisible((x) => { const m = x.material; if (!m || Array.isArray(m)) return; const t = this.twin(m); if (m.color && t.color) t.color.copy(m.color); if (m.opacity !== t.opacity) t.opacity = m.opacity; x.material = t; this.sw.push(x, m); });
}
swapOut() { for (let i = 0; i < this.sw.length; i += 2) this.sw[i].material = this.sw[i + 1]; this.sw.length = 0; }
forWorld(w) { if (this.twinsFor === w) return; for (const t of this.twins.values()) t.dispose(); this.twins.clear(); this.twinsFor = w; }
begin(scene, o, size) {
this.forWorld(o.world);
this.vis = o.hide.filter(Boolean).map((x) => [x, x.visible]);
for (const [x] of this.vis) x.visible = false;
this.swapIn(scene);
const gm = o.world.root.userData.glowMat;
if (gm) { this.gs = gm.uniforms.scale.value; gm.uniforms.scale.value = size * Math.tan(o.fov * Math.PI / 360) / Math.max(200, o.viewH); }
const sm = o.world.root.userData.skyMat; if (sm) sm.uniforms.stars.value = 0;
}
end(o) {
this.swapOut();
for (const [x, v] of this.vis) x.visible = v;
const gm = o.world.root.userData.glowMat; if (gm) gm.uniforms.scale.value = this.gs;
const sm = o.world.root.userData.skyMat; if (sm) sm.uniforms.stars.value = 1;
}
warm(scene, o) {
const r = this.r, prev = r.getRenderTarget(), pf = r.getActiveCubeFace(), pm = r.getActiveMipmapLevel();
this.begin(scene, o, COURSE_SIZE);
r.setRenderTarget(this.course, 0);
const done = r.compileAsync(scene, this.camC.children[0] || this.camC);
r.setRenderTarget(prev, pf, pm);
this.end(o);
return done;
}
coords(cam) { if (cam.coordinateSystem !== this.r.coordinateSystem) { cam.coordinateSystem = this.r.coordinateSystem; cam.updateCoordinateSystem(); } }
bake(scene, at, o) {
const t0 = performance.now();
this.coords(this.camC);
this.camC.position.copy(at); this.camC.updateMatrixWorld(true);
this.begin(scene, o, COURSE_SIZE);
this.camC.update(this.r, scene);
this.end(o);
this.bakedFor = o.world; this.primed = false; this.bakeMs = performance.now() - t0;
}
bakeRoom(scene, at, hide) {
if (!this.room) { this.room = this.target(ROOM_SIZE); this.camR = new THREE.CubeCamera(0.1, 80, this.room); }
const t0 = performance.now();
this.coords(this.camR);
this.camR.position.copy(at); this.camR.updateMatrixWorld(true);
const vis = hide.filter(Boolean).map((x) => [x, x.visible]);
for (const [x] of vis) x.visible = false;
this.camR.update(this.r, scene);
for (const [x, v] of vis) x.visible = v;
this.roomMs = performance.now() - t0;
}
update(scene, at, o, n) {
const t0 = performance.now(), r = this.r, rt = this.live, cams = this.camL.children;
const prime = !this.primed || at.distanceToSquared(this.at) > 15 * 15;
if (prime) { n = 6; this.face = 0; this.primed = true; }
this.at.copy(at);
this.coords(this.camL);
this.camL.position.copy(at); this.camL.updateMatrixWorld(true);
const pt = r.getRenderTarget(), pf = r.getActiveCubeFace(), pm = r.getActiveMipmapLevel();
this.begin(scene, o, LIVE_SIZE);
for (let k = 0; k < n; k++) {
rt.texture.generateMipmaps = k === n - 1;
r.setRenderTarget(rt, this.face); r.render(scene, cams[this.face]);
this.face = (this.face + 1) % 6;
}
rt.texture.generateMipmaps = true;
r.setRenderTarget(pt, pf, pm);
this.end(o);
const ms = performance.now() - t0;
if (!prime) { this.cpu.push(ms); if (this.cpu.length > 600) this.cpu.shift(); this.ema += (ms - this.ema) * 0.1; }
return prime ? -1 : ms;
}
watch(dt, frameEma, racing) {
this.overT = this.ema > BUDGET_MS ? this.overT + dt : 0;
this.slowT = racing && frameEma > 19.5 ? this.slowT + dt : Math.max(0, this.slowT - dt);
if (this.overT > 1) return `its own work ${this.ema.toFixed(1)} ms`;
if (this.slowT > 2) return `slow frames (${frameEma.toFixed(1)} ms)`;
return null;
}
dispose() { this.course.dispose(); this.live.dispose(); if (this.room) this.room.dispose(); }
}

