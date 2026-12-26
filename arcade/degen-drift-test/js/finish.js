
import * as THREE from '../vendor/three/three.module.min.js?v=1.4.2-smooth1';
import * as ART from './art.js?v=1.4.2-smooth1';
import { view } from './fit.js?v=1.4.2-smooth1';
import { sweep } from './sweep.js?v=1.4.2-smooth1';
const LONG = 1.2, SWING = 2.5, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k, soft = (k) => (k = clamp(k, 0, 1), k * k * (3 - 2 * k));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
export class Finish {
constructor(g) {
this.g = g; this.beat = null; this.rig = null; this.p = [0, 0, 0]; this.look = new THREE.Vector3();
const press = (e) => {
const B = this.beat; if (!B || e.repeat) return;
const sure = e.type === 'keydown' ? /^(Enter|NumpadEnter|Escape)$/.test(e.code) : e.pointerType === 'mouse';
if (e.type === 'keydown' && /^(Enter|NumpadEnter|Escape|Space|Tab)$/.test(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); }
if (sure || B.t > 0.4) this.end();
};
addEventListener('keydown', press, true); addEventListener('pointerdown', press, true);
}
get on() { return !!this.beat; }
words(o) { const el = document.createElement('div'); el.className = 'finbeat'; el.innerHTML = `<div class="fbw">${ART.glow(o.word, o.glow || '#ff3fa4', 'lg', 1.35)}${ART.title(o.word, '', o.tone || 'chrome', 1.35)}</div><div class="fbn num ${o.best ? 'best' : ''}">${o.num}</div>`; return el; }
start(o, then) {
if (!sweep('finish')) { then(); return; }
const g = this.g, el = this.words(o);
g.ui.el.appendChild(el); this.beat = { el, then, t: 0, at: performance.now(), hit: false, still: still() }; this.rig = null;
if (g.world.gate) g.world.gate.lights(0);
}
end() {
const B = this.beat, g = this.g, ui = g.ui; if (!B) return; this.beat = null; B.el.remove();
if (g.state !== 'results') return;
B.then();
const now = performance.now(), left = Math.max(320, 900 - (now - B.at)), p = ui.el.querySelector('.results, .duelleg');
if (!p) return;
if (ui.holdT) ui.holdT = [now, left]; ui.shownAt = Math.max(B.at, now - 580);
p.classList.add('seen'); p.style.setProperty('--hb', (left / 1000 - 0.02).toFixed(2) + 's');
}
tick(dt) {
const g = this.g, B = this.beat; if (g.state !== 'results') { this.rig = null; if (B) { this.beat = null; B.el.remove(); } return dt; }
if (!B) return dt;
if (!B.el.isConnected) { this.beat = null; return dt; }
B.t += dt;
if (!B.hit && B.t > 0.16) { B.hit = true; g.sound.ui('stamp'); }
if (g.input.edge('PadPause') || (B.t > 0.4 && g.input.edge('PadA', 'PadB')) || B.t >= LONG) { this.end(); g.input.endFrame(); return dt; }
if (B.still) return dt;
const k = dt * mix(0.45, 1, soft((B.t - 0.8) / 0.4)); g.time += k - dt; return k;
}
drive(c = this.g.car, off = false) {
const t = c.track, v = c.speed, s = c.s + clamp(7 + v * 0.42, 9, 30); t.point(s, c.lat * 0.4, this.p);
c.reverse = false;
const steer = clamp(wrap(Math.atan2(this.p[0] - c.x, this.p[2] - c.z) - c.psi) * 2.4 - c.r * 0.12, -1, 1), go = off ? v < 48 : this.beat && v < 40;
return { steer: c.u > 1 ? steer : 0, throttle: go ? (off ? 0.8 : 0.4) : 0, brake: go ? 0 : v > 20 ? 0.5 : 0.3, handbrake: 0, analog: true, ai: true };
}
cam(dt) {
const g = this.g, c = g.car, cam = g.camera, V = view, panel = /^(results|duel-result|duel-leg)$/.test(g.ui.name) ? g.ui.el.querySelector('.panel.rv') : null, now = performance.now();
if (panel !== this.pan || now - this.panAt > 250) { this.pan = panel; this.panAt = now; this.panSide = !!panel && sweep('verdict') && getComputedStyle(panel).getPropertyValue('--side').trim() === '1'; this.panLeft = this.panSide ? panel.offsetLeft : 0; }
const side = this.panSide;
if (!(sweep('finish') || side) || (this.beat && this.beat.still)) return false;
let R = this.rig; const D = g.ui.duel, foe = D && D.coasting && D.mesh ? D.rival : null;
if (!R) {
if (still() && !side) return false;
const half = c.track.half[c.trackI], room = (s) => half - s * c.lat > 4.2, x = cam.position.x - c.x, z = cam.position.z - c.z; let sd = room(-1) ? -1 : 1;
if (foe && Math.hypot(foe.x - c.x, foe.z - c.z) < 12 && (foe.lat - c.lat) * sd > 0.6 && room(-sd)) sd = -sd;
let a0 = wrap(Math.atan2(x, z) - c.psi); if (a0 * sd < -0.6) a0 += sd * 2 * Math.PI;
R = this.rig = { sd, a0, r0: Math.hypot(x, z), h0: cam.position.y - c.y, f0: cam.fov, psi: c.psi, t: still() ? 99 : 0, q: 0, l0: [this.g.cam.look.x - c.x, this.g.cam.look.y - c.y, this.g.cam.look.z - c.z] };
}
R.t += dt; R.psi += wrap(c.psi - R.psi) * Math.min(1, dt * 4); R.q = side ? Math.min(1, R.q + dt / (R.t > 90 ? 0.001 : 0.9)) : 0;
const k = soft(R.t / SWING), q = soft(R.q), W = V.w, H = V.h, left = side ? this.panLeft : W, f1 = side && left < W * 0.5 ? 52 : 42, fov = mix(R.f0, f1, k), tanH = Math.tan(f1 * Math.PI / 360) * W / H;
const r1 = side ? clamp(2.8 / (left / W * tanH), 4.8, 11) : 5.4, sway = still() ? 0 : Math.sin(Math.max(0, R.t - SWING) * 0.18) * 0.12;
const a = mix(R.a0, R.sd * (0.66 + sway), k), r = mix(R.r0, r1, k) - 1.1 * Math.sin(Math.PI * k), h = mix(R.h0, 1.0, soft(R.t / 1.1)) - 0.25 * Math.sin(Math.PI * k), th = R.psi + a;
let x = c.x + Math.sin(th) * r, z = c.z + Math.cos(th) * r;
const tr = c.track, w = tr.closest(x, z, c.trackI, 30), lim = tr.halfAt(w.i, w.f) - 0.55;
if (Math.abs(w.lat) > lim) { const o = (Math.abs(w.lat) - lim) * Math.sign(w.lat); x -= tr.tz[w.i] * o; z += tr.tx[w.i] * o; }
cam.position.set(x, Math.max(c.y + h, tr.heightAt(w.i, w.f) + 0.55), z);
this.look.set(c.x + mix(R.l0[0], 0, k), c.y + mix(R.l0[1], 0.62, k), c.z + mix(R.l0[2], 0, k)); cam.lookAt(this.look);
cam.fov = fov; const dx = Math.round((W - left) / 2 * q), dy = Math.round(-H * 0.07 * soft(R.t / 0.8));
cam.setViewOffset(W, H, dx, dy, W, H); if (foe) D.mesh.group.visible = Math.hypot(cam.position.x - foe.x, cam.position.z - foe.z) > 3.2; return true;
}
}

