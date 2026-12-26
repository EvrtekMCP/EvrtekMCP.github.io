
import * as THREE from '../vendor/three/three.module.min.js?v=1.4.2-smooth1';
import { TUNING } from './config.js?v=1.4.2-smooth1';
import { sweep } from './sweep.js?v=1.4.2-smooth1';
import { calm } from './access.js?v=1.4.2-smooth1';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const VIEW = { close: [-1.5, -0.4], chase: [0, 0], far: [2.2, 0.75] };
export const VIEWS = Object.keys(VIEW);
export class ChaseCam {
constructor(camera) { this.cam = camera; this.pos = new THREE.Vector3(); this.look = new THREE.Vector3(); this.yaw = 0; this.shakeT = 0; this.kick = 0; this.ready = false; this._p = [0, 0, 0]; this.inside = sweep('tunnelcam'); this.view = 'chase'; this.vd = 0; this.vh = 0; }
setView(v, now) { this.view = VIEW[v] ? v : 'chase'; if (now) [this.vd, this.vh] = VIEW[this.view]; }
snap(car) { this.ready = false; this.end = this.go = 0; this.update(car, 0.016); }
hit(strength) { this.kick = Math.min(1, this.kick + strength); }
update(car, dt, time = 0) {
const C = TUNING.camera;
const vYaw = car.speed > 3 ? Math.atan2(car.vx, car.vz) : car.psi;
const target = car.psi + wrap(vYaw - car.psi) * C.velocityBlend * clamp(car.speed / 8, 0, 1);
if (!this.ready) this.yaw = target; else this.yaw += wrap(target - this.yaw) * Math.min(1, dt * C.yawStiffness);
const sx = Math.sin(this.yaw), sz = Math.cos(this.yaw);
{ const [d, h] = VIEW[this.view], k = this.ready ? Math.min(1, dt * 9) : 1; this.vd += (d - this.vd) * k; this.vh += (h - this.vh) * k; }
const dist = C.distance + this.vd;
let px = car.x - sx * dist, pz = car.z - sz * dist;
const tr = car.track, q = tr.closest(px, pz, car.trackI, 30), inside = this.inside && !!tr.wrapI, lim = inside ? this.lim(tr, q) : tr.halfAt(q.i, q.f) + 1.4;
let up = 0; const rock = inside ? this.k : 0;
if (inside) { if (Math.abs(q.lat) > lim || (this.go > 0 && this.ready)) { const l = clamp(q.lat, -lim, lim); up = this.slide(tr, car, q, l, dist, rock, dt); [px, , pz] = tr.point(this.at, l, this._p); } else this.end = this.go = 0; }
else if (Math.abs(q.lat) > lim) { const lx = tr.tz[q.i], lz = -tr.tx[q.i], over = Math.abs(q.lat) - lim; px -= lx * Math.sign(q.lat) * over; pz -= lz * Math.sign(q.lat) * over; }
const groundY = tr.heightAt(q.i, q.f);
let py = Math.max(car.y, groundY) + C.height + this.vh + up; if (inside && this.vh > 0 && lim < tr.halfAt(q.i, q.f) + 0.25) py = Math.min(py, groundY + 2.6);
const want = this._v || (this._v = new THREE.Vector3());
want.set(px, py, pz);
if (!this.ready) { this.pos.copy(want); this.ready = true; } else this.pos.lerp(want, Math.min(1, dt * C.stiffness));
const ahead = C.lookAhead * clamp(car.speed / 20, 0, 1);
this.look.set(car.x + Math.sin(vYaw) * ahead, car.y + C.lookHeight, car.z + Math.cos(vYaw) * ahead);
this.kick = Math.max(0, this.kick - dt * 2.2);
const slide = clamp(Math.abs(car.beta) / 0.6, 0, 1) * clamp(car.speed / 30, 0, 1);
const soft = calm(), amp = soft ? 0 : C.shake * slide + C.hitShake * this.kick * this.kick;
const n = (f, o) => Math.sin(time * f + o) * 0.6 + Math.sin(time * f * 2.3 + o * 1.7) * 0.4;
this.cam.position.set(this.pos.x + n(21, 1) * amp, this.pos.y + n(27, 2) * amp * 0.7, this.pos.z + n(19, 3) * amp);
if (inside) this.hold(tr, car, this.cam.position);
this.cam.lookAt(this.look);
const fov = C.fov + (soft ? Math.min(4, C.fovKick) : C.fovKick) * clamp((car.speed * 3.6 - 40) / 170, 0, 1);
if (Math.abs(this.cam.fov - fov) > 0.05) { this.cam.fov += (fov - this.cam.fov) * Math.min(1, dt * 3); this.cam.updateProjectionMatrix(); }
}
lim(tr, q) { const j = tr.wrapI(q.i + 1), R = this.rocks(tr), at = (a) => a[q.i] + (a[j] - a[q.i]) * q.f, t = at(R[0]), b = at(R[q.lat < 0 ? 1 : 2]); this.k = Math.max(t, b); this.sky = 1 - t; return tr.halfAt(q.i, q.f) + 1.4 - Math.max(1.2 * t, 0.8 * b); }
rocks(tr) {
if (this.rocksOf === tr) return this._r; this.rocksOf = tr; const n = tr.n, ease = (on) => { const o = new Float32Array(n); for (let i = 0; i < n; i++) if (on[i]) for (let d = -11; d <= 11; d++) { const j = tr.wrapI(i + d), v = Math.min(1, (11 - Math.abs(d)) / 8); if (v > o[j]) o[j] = v; } return o; };
const on = [new Uint8Array(n), new Uint8Array(n), new Uint8Array(n)]; for (let i = 0; i < n; i++) on[0][i] = tr.kind[i] === 2 ? 1 : 0;
for (const z of tr.zones) for (let d = 4; d < z.len - 3; d++) on[z.side > 0 ? 1 : 2][Math.floor(tr.wrapS(z.s0 + d) / tr.step) % n] = 1;
return (this._r = on.map(ease));
}
slide(tr, car, q, lat, dist, rock, dt) {
const a = tr.ds(car.s, q.s), near = dist * 0.66 * rock, dl = Math.abs(lat - car.lat), need = dl < near ? Math.sqrt(near * near - dl * dl) : 0, w = Math.min(1, need / 2);
if (!this.end) this.end = a > 0 ? 1 : -1; else if (a * this.end < -2.5 * w) { this.end = -this.end; if (need) { this.from = this.al; this.go = 1; } }
let al = a + (Math.max(a * this.end, need) * this.end - a) * w, over = 0;
if (this.go > 0) { this.go = Math.max(0, this.go - dt / Math.max(0.8, dist / 8)); const g = this.go, e = g * g * (3 - 2 * g); al += (this.from - al) * e; over = (0.55 + 1.05 * this.sky) * Math.sin(Math.PI * e); }
this.al = al; this.at = car.s + al; return rock * (0.6 * clamp(1 - Math.hypot(al, dl) / dist, 0, 0.5) + over);
}
hold(tr, car, p) { const q = tr.closest(p.x, p.z, car.trackI, 30), lim = this.lim(tr, q) + 0.08 + (1 - this.k), o = Math.abs(q.lat) - lim; if (o > 0) { const s = Math.sign(q.lat) * o; p.x -= tr.tz[q.i] * s; p.z += tr.tx[q.i] * s; } }
}

