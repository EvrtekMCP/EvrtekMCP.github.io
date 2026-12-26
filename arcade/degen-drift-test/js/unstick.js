
import { keyName } from './input.js?v=1.4.2-smooth1';
export const RESET = '<svg class="unsi" viewBox="0 0 48 48" aria-hidden="true"><path d="M10.6 31.4A15.5 15.5 0 1 1 24 39.5" fill="none" stroke="currentColor" stroke-width="4.2" stroke-linecap="round"/><path d="M4.6 32.6l6.2-3.1 3.4 6.2" fill="none" stroke="currentColor" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/><rect x="19.4" y="15.4" width="9.2" height="17.2" rx="3.2" fill="currentColor"/><path d="M21 20.8h6l-.8 3h-4.4z" fill="#140a26"/></svg>';
const STILL = 7 / 3.6, ROLLING = 14 / 3.6, HELD_S = 2, WRONG_S = 2.5;
export class Unstick {
constructor(g) {
this.g = g; this.t = 0; this.w = 0; this.why = '';
const b = this.el = document.createElement('button'); b.className = 'unstk'; b.type = 'button'; b.hidden = true; b.dataset.tpass = ''; b.setAttribute('aria-label', 'Reset the car');
b.innerHTML = `<i></i>${RESET}<kbd></kbd>`; b.addEventListener('click', () => this.press());
g.hud.root.appendChild(b);
}
press() { const g = this.g; if (g.state !== 'run' || this.el.hidden) return; this.hide(); g.sound.ui('click'); g.resetCar(); }
hide() { this.t = this.w = 0; this.why = ''; this.el.hidden = true; this.el.blur(); }
tick(dt, inp) {
const g = this.g, c = g.car, put = Math.hypot(c.x - this.x, c.z - this.z) > 3; this.x = c.x; this.z = c.z;
if (g.state !== 'run' || g.run.time < 3 || put) { if (!this.el.hidden || this.t || this.w) this.hide(); return; }
const i = c.trackI, tr = g.track, tx = tr.tx[i], tz = tr.tz[i], free = !!g.pg;
const facing = Math.sin(c.psi) * tx + Math.cos(c.psi) * tz, along = c.vx * tx + c.vz * tz;
this.t = c.speed < STILL && (inp.throttle > 0.3) !== (inp.brake > 0.3) && !(inp.handbrake > 0.3) ? this.t + dt : c.speed < STILL && this.why === 'still' ? this.t : 0;
this.w = !free && facing < -0.3 && along < 1 ? this.w + dt : 0;
if (!this.why) { const why = this.t >= HELD_S ? 'still' : this.w >= WRONG_S ? 'wrong' : ''; if (why) this.show(why); return; }
if (this.why === 'still' ? c.speed > ROLLING && !this.w : facing > 0.1 || along > 3) this.hide();
}
show(why) {
const g = this.g, el = this.el, inp = g.input, k = el.querySelector('kbd'), pad = !!inp.pad && !inp.keys.size;
this.why = why; const touch = inp.touch;
k.hidden = touch && !pad; k.className = pad ? 'pad' : ''; k.textContent = pad ? 'Y' : keyName(inp.keysFor('reset')[0]);
el.classList.toggle('free', !touch); el.style.left = el.style.top = '';
const b = !touch && g.car.speed < ROLLING ? g.carBox() : null;
if (b) { const R = g.hud.root.getBoundingClientRect(), right = R.width - b.x - b.w, w = 150; if (right > w || b.x < w) el.style.left = Math.min(R.width - w, b.x + b.w + 0.03 * R.width) + 'px'; else el.style.left = Math.max(12, b.x - w - 0.01 * R.width) + 'px'; el.style.top = Math.max(0.2 * R.height, Math.min(0.72 * R.height, b.y + b.h * 0.35)) + 'px'; }
el.classList.toggle('corner', !touch && !b);
el.hidden = false;
}
pause() {
const g = this.g, h = g.ui.el.querySelector('.pause .phead'); if (!h || g.pausedFrom !== 'run' || g.pg || h.querySelector('.unsbtn')) return;
h.insertAdjacentHTML('beforeend', `<button class="icon-btn unsbtn" data-act="resetcar" aria-label="Reset the car">${RESET}</button>`);
}
}

