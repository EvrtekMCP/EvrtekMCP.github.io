
import * as THREE from '../vendor/three/three.module.min.js?v=1.4.2-smooth1';
import { letters } from './art.js?v=1.4.2-smooth1';
const SKEW = Math.tan(12 * Math.PI / 180);
export const SIGN = {
gap: 1.9,
margin: 0.13,
garageH: 0.3,
ownerMax: 0.4,
lineGap: 0.12,
tube: 0.085,
tubeMin: 0.018, tubeMax: 0.042,
};
export function strokes(d) {
const out = []; let x = 0, y = 0, sx = 0, sy = 0;
for (const m of d.matchAll(/([MLHVZ])([^MLHVZ]*)/g)) {
const c = m[1], n = m[2].trim() ? m[2].trim().split(/[\s,]+/).map(Number) : [];
if (c === 'M') { x = sx = n[0]; y = sy = n[1]; for (let i = 2; i + 1 < n.length; i += 2) { out.push([x, y, n[i], n[i + 1]]); x = n[i]; y = n[i + 1]; } }
else if (c === 'L') for (let i = 0; i + 1 < n.length; i += 2) { out.push([x, y, n[i], n[i + 1]]); x = n[i]; y = n[i + 1]; }
else if (c === 'H') { out.push([x, y, n[0], y]); x = n[0]; }
else if (c === 'V') { out.push([x, y, x, n[0]]); y = n[0]; }
else if (c === 'Z') { if (x !== sx || y !== sy) out.push([x, y, sx, sy]); x = sx; y = sy; }
}
return out.filter((s) => Math.hypot(s[2] - s[0], s[3] - s[1]) > 1e-6);
}
export function layout(lines, w, h) {
const S = SIGN, avail = w - 2 * S.margin, L = lines.map((t) => letters(t, S.gap));
const units = L.map((l) => l.w + 10 * SKEW);
const hG = Math.min(S.garageH, avail / units[1] * 10);
const hO = Math.min(S.ownerMax, avail / units[0] * 10, h - 2 * 0.1 - S.lineGap - hG);
const heights = [hO, hG], total = hO + S.lineGap + hG;
let top = total / 2;
return L.map((l, i) => {
const k = heights[i] / 10, wide = units[i] * k, x0 = -wide / 2, y0 = top - heights[i];
top -= heights[i] + S.lineGap;
const segs = strokes(l.d).map(([ax, ay, bx, by]) => [x0 + (ax - SKEW * (ay - 10)) * k, y0 + (10 - ay) * k, x0 + (bx - SKEW * (by - 10)) * k, y0 + (10 - by) * k]);
return { text: lines[i], h: heights[i], tube: Math.max(S.tubeMin, Math.min(S.tubeMax, heights[i] * S.tube)), w: wide, segs };
});
}
function tubes(lay, depth) {
const pos = [];
const q = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), P = q.attributes.position;
const m = new THREE.Matrix4(), v = new THREE.Vector3();
for (const line of lay) for (const [ax, ay, bx, by] of line.segs) {
const len = Math.hypot(bx - ax, by - ay), t = line.tube;
m.makeRotationZ(Math.atan2(by - ay, bx - ax)).scale(v.set(len + t, t, t)).setPosition((ax + bx) / 2, (ay + by) / 2, depth + t / 2);
for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); pos.push(v.x, v.y, v.z); }
}
q.dispose();
const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeBoundingSphere();
return g;
}
const SPILL = 0.42, PPM = 150;
function glowCanvas(lay, w, h, canvas) {
const W = Math.round((w + 2 * SPILL) * PPM), H = Math.round((h + 2 * SPILL) * PPM);
const c = canvas || document.createElement('canvas'); c.width = W; c.height = H;
const g = c.getContext('2d'); g.clearRect(0, 0, W, H); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.shadowColor = '#fff';
const px = (x) => (x + w / 2 + SPILL) * PPM, py = (y) => (h / 2 + SPILL - y) * PPM;
for (const [blur, width, alpha] of [[44, 3.2, 0.32], [16, 1.6, 0.55]]) {
g.shadowBlur = blur; g.globalAlpha = alpha;
for (const line of lay) { g.lineWidth = line.tube * PPM * width; g.beginPath(); for (const [ax, ay, bx, by] of line.segs) { g.moveTo(px(ax), py(ay)); g.lineTo(px(bx), py(by)); } g.stroke(); }
}
g.globalAlpha = 1; g.shadowBlur = 0;
return c;
}
export class NameSign {
constructor(at, w, h) {
this.at = at.clone(); this.w = w; this.h = h;
this.group = new THREE.Group(); this.group.name = 'name-sign'; this.group.position.copy(at);
this.tubeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1), fog: false });
this.tubeMat.customProgramCacheKey = () => 'dd-room-signtubes';
this.tubes = new THREE.Mesh(new THREE.BufferGeometry(), this.tubeMat); this.tubes.name = 'name-sign-tubes';
this.canvas = document.createElement('canvas');
this.glowTex = new THREE.CanvasTexture(this.canvas);
this.glowMat = new THREE.MeshBasicMaterial({ map: this.glowTex, color: new THREE.Color(1, 1, 1), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
this.glowMat.customProgramCacheKey = () => 'dd-room-signglow';
this.glow = new THREE.Mesh(new THREE.PlaneGeometry(w + 2 * SPILL, h + 2 * SPILL), this.glowMat); this.glow.name = 'name-sign-glow';
this.glow.position.z = 0.004; this.glow.renderOrder = 3;
this.group.add(this.glow, this.tubes);
this.lines = null; this.colour = new THREE.Color(1, 1, 1); this.segsWorld = [];
}
setText(lines) {
const key = lines.join('\n'); if (key === this.key) return false;
this.key = key; this.lines = lines.slice();
this.lay = layout(lines, this.w, this.h);
this.tubes.geometry.dispose(); this.tubes.geometry = tubes(this.lay, 0.012);
glowCanvas(this.lay, this.w, this.h, this.canvas); this.glowTex.needsUpdate = true;
const o = this.at;
this.segsWorld = []; for (const line of this.lay) for (const [ax, ay, bx, by] of line.segs) this.segsWorld.push([[o.x + ax, o.y + ay, o.z + 0.03], [o.x + bx, o.y + by, o.z + 0.03], line.tube * 0.9]);
return true;
}
setColour(c, glow = 0.34) { this.colour.copy(c); this.tubeMat.color.copy(c); this.glowMat.color.copy(c).multiplyScalar(glow); }
dispose() { this.tubes.geometry.dispose(); this.glow.geometry.dispose(); this.tubeMat.dispose(); this.glowMat.dispose(); this.glowTex.dispose(); }
}

