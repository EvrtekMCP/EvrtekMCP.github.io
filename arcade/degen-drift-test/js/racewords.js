
import * as THREE from '../vendor/three/three.module.min.js?v=1.4.2-smooth1';
import * as ART from './art.js?v=1.4.2-smooth1';
import { view } from './fit.js?v=1.4.2-smooth1';
import { sweep } from './sweep.js?v=1.4.2-smooth1';
const TONE = { 3: ['red', '#ff2d55'], 2: ['hot', '#ff7a3c'], 1: ['gold2', '#ffb347'], 0: ['green', '#2dff9a'] };
const TURN = '<svg class="wwi" viewBox="0 0 44 40" aria-hidden="true"><path d="M8 35V18.5C8 10.5 13.5 6 20.5 6S33 10.5 33 18.5V25" fill="none" stroke="#14072a" stroke-width="10" stroke-linecap="square"/><path d="M22.5 21.5H43.5L33 35.5Z" fill="#14072a" stroke="#14072a" stroke-width="4" stroke-linejoin="round"/><path d="M8 35V18.5C8 10.5 13.5 6 20.5 6S33 10.5 33 18.5V25" fill="none" stroke="#ff3d5a" stroke-width="5.6" stroke-linecap="square"/><path d="M24 22.5H42L33 34.5Z" fill="#ff3d5a"/></svg>';
const G0 = 'M5.00 2.2V0H0.00V10H5.00V5.4H2.20', G1 = 'M5 0H1.5L0 1.5V8.5L1.5 10H5V6.1H3.5', word = (s) => s.split(G0).join(G1);
const v = new THREE.Vector3(), box = new THREE.Box3();
export class RaceWords {
constructor(g) {
this.g = g; this.w = 0; this.on = false;
if (sweep('count')) { this.el = document.createElement('div'); this.el.className = 'cnt'; g.hud.root.appendChild(this.el); this.el.addEventListener('animationend', (e) => { if (e.target === this.el.firstElementChild) this.el.replaceChildren(); }); }
if (sweep('wrongway')) { this.ww = document.createElement('div'); this.ww.className = 'co ww'; this.ww.setAttribute('role', 'alert'); this.ww.setAttribute('aria-label', 'Wrong way'); this.ww.innerHTML = `${TURN}<span class="cw"><span class="cl">${ART.glow('WRONG WAY', '#ff2d55', 'lg', 1.35)}${ART.title('WRONG WAY', '', 'red', 1.35)}</span></span>`; }
}
y(x, h, z) { v.set(x, h, z).project(this.g.camera); return (1 - v.y) / 2 * view.h; }
top() { const g = this.g, m = g.carMesh.body; if (this.of !== m || this.at !== g.car.y) { this.of = m; this.at = g.car.y; m.updateWorldMatrix(true, true); this.h = Math.min(g.car.y + 2.6, Math.max(g.car.y + 1.3, box.setFromObject(m).max.y)); } return this.h; }
say(n) {
const g = this.g, H = view.h, c = g.car, R = g.hud.root.getBoundingClientRect(), T = (g.duel ? document.getElementById('d-gapbox') : g.hud.e.total).getBoundingClientRect(), gate = g.world.gate;
let y0 = T.bottom - R.top, x = 50; const y1 = this.y(c.x, this.top(), c.z);
if (gate && gate.under) { y0 = Math.max(y0, this.y(...gate.under)); x = 50 + 50 * Math.max(-0.24, Math.min(0.24, v.x)); }
const room = Math.max(0.1 * H, y1 - y0), h = Math.min(room * 0.98, 0.19 * H), [tone, col] = TONE[n], t = n ? String(n) : 'GO!';
this.el.style.left = x.toFixed(2) + '%'; this.el.style.top = ((y0 + y1) / 2).toFixed(1) + 'px'; this.el.style.fontSize = h.toFixed(1) + 'px';
this.el.innerHTML = `<span class="${n ? 'cnn' : 'cngo'}">${word(ART.glow(t, col, 'lg', 1.3) + ART.title(t, '', tone, 1.3))}</span>`;
const tag = g.duel && document.getElementById('d-tag'); if (tag && +tag.style.opacity > 0) { const q = tag.firstElementChild.getBoundingClientRect(), w = this.el.firstElementChild.offsetWidth * (n ? 0.52 : 0.58), at = R.width * x / 100, r = q.left - R.left - 5; if (q.right - R.left > at && at + w > r) this.el.style.left = Math.max(r - w, at - 1.2 * w).toFixed(1) + 'px'; }
}
leg(D) { const H = this.g.hud, lead = D.leg.playerLeads; H.e.msg.classList.remove('show'); for (const x of H.e.co.querySelectorAll('.leg')) x.remove(); H.callout('leg', D.legNo === 3 ? 'ONE MORE TIME' : (sweep('duelcall') ? ['CHASE RUN', 'LEAD RUN'] : ['YOU CHASE', 'YOU LEAD'])[lead ? 1 : 0], null, lead ? 'cyan' : 'pink'); }
tick(dt) {
const g = this.g, c = g.car, run = g.state === 'run';
if (this.el && this.el.firstElementChild && !run && g.state !== 'countdown') this.el.replaceChildren();
if (this.el && g.run !== this.run) { this.run = g.run; if (g.state === 'countdown') { this.el.replaceChildren(); if (g.duel) this.leg(g.duel); } }
if (!this.ww) return;
let bad = false;
if (run && !g.pg && g.run.time > 1) {
const i = c.trackI, tx = g.track.tx[i], tz = g.track.tz[i], facing = Math.sin(c.psi) * tx + Math.cos(c.psi) * tz, along = c.vx * tx + c.vz * tz;
bad = this.on ? facing < 0.1 && along < 2 : facing < -0.25 && along < 0.5; this.w = bad ? this.w + dt * (c.speed > 3 || this.on ? 1 : 0.5) : 0;
} else if (g.state !== 'paused') this.w = 0; else return;
const on = this.w >= 1, H = g.hud;
if (on !== this.on) { this.on = on; H.mute = on; if (on) { H.e.co.replaceChildren(); } else { this.ww.remove(); H.band(); } }
if (on && !this.ww.isConnected && !H.e.co.firstElementChild) { H.e.co.append(this.ww); H.band(); }
}
}

