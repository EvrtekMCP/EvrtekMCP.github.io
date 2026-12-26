
import { title as lettering } from './art.js?v=1.4.2-smooth1';
export const painted = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
export const noLine = (e) => navigator.onLine === false || /fetch|import|network|load failed|error loading/i.test(String((e && e.message) || e));
document.addEventListener('error', (e) => { if (e.target.tagName === 'IMG') e.target.classList.add('gone'); }, true);
document.addEventListener('load', (e) => { if (e.target.tagName === 'IMG') e.target.classList.remove('gone'); }, true);
addEventListener('online', () => { for (const i of document.querySelectorAll('img.gone')) i.src = i.src; });
export class Loader {
constructor() {
this.el = document.getElementById('boot'); this.fill = document.getElementById('boot-fill'); this.what = document.getElementById('boot-what');
this.on = false; this.f = 0; this.shown = 0;
}
set(f) { this.f = Math.max(this.f, Math.min(1, f)); this.fill.classList.add('live'); this.fill.style.transform = `scaleX(${this.f.toFixed(3)})`; }
async show(text) {
this.on = true; this.f = 0;
this.what.textContent = text || '';
this.fill.style.transition = 'none'; this.set(0.03); void this.fill.offsetWidth; this.fill.style.transition = '';
this.el.classList.add('loading');
await painted(); this.shown = performance.now();
}
async step(f) { this.set(f); if (performance.now() - this.shown > 30) { await painted(); this.shown = performance.now(); } }
hide() { this.set(1); this.on = false; this.el.classList.remove('loading'); }
stuck(title = '', why) { this.el.classList.toggle('stuck', title !== null); if (title) { const s = document.getElementById('stuck'); s.querySelector('.lt').outerHTML = lettering(title); s.querySelector('p').textContent = why; } }
}
export function taps(root, fire, selector = '[data-act]') {
let down = null, quietUntil = 0, at = 0;
const hit = (el) => { const b = el && el.closest ? el.closest(selector) : null; return b && root.contains(b) && !b.disabled ? b : null; };
const away = (e) => { if (down && e.pointerId === down.id) release(); };
const release = () => { if (!down) return; down.el.classList.remove('pressed'); down = null; removeEventListener('pointerup', away); removeEventListener('pointercancel', away); };
root.addEventListener('pointerdown', (e) => {
if (e.button > 0) return;
const b = hit(e.target); if (!b) return;
release();
down = { el: b, id: e.pointerId, type: e.pointerType }; at = performance.now();
b.classList.add('pressed');
addEventListener('pointerup', away); addEventListener('pointercancel', away);
});
root.addEventListener('pointerup', (e) => {
if (!down || e.pointerId !== down.id) return;
const d = down; release();
if (d.type === 'mouse') return;
if (!d.el.isConnected || hit(document.elementFromPoint(e.clientX, e.clientY)) !== d.el) return;
quietUntil = performance.now() + 800;
fire(d.el, at);
});
root.addEventListener('pointercancel', release);
root.addEventListener('click', (e) => {
if (performance.now() < quietUntil) { e.preventDefault(); e.stopPropagation(); return; }
const b = hit(e.target); if (b) fire(b, e.detail ? at : undefined);
});
}

