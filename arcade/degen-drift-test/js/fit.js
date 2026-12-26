
import { sweep } from './sweep.js?v=1.4.2-smooth1';
const LOW = sweep('phonetype') ? 480 : 430;
const doc = document.documentElement;
export const view = { x: 0, y: 0, w: Math.max(1, innerWidth), h: Math.max(1, innerHeight) };
export const embedded = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
const mq = (q) => { try { return matchMedia(q).matches; } catch (e) { return false; } };
export const standalone = navigator.standalone === true || mq('(display-mode: standalone)') || mq('(display-mode: fullscreen)');
const listeners = [];
let seen = null, timer = 0, io = null, probe = null;
function measure() {
const vv = window.visualViewport;
let x0 = 0, y0 = 0, x1 = innerWidth, y1 = innerHeight;
if (vv && vv.width > 0 && vv.height > 0) { x0 = vv.offsetLeft; y0 = vv.offsetTop; x1 = x0 + vv.width; y1 = y0 + vv.height; }
if (seen) {
const a = Math.max(x0, seen.left), b = Math.max(y0, seen.top), c = Math.min(x1, seen.right), d = Math.min(y1, seen.bottom);
if (c - a >= Math.min(320, (x1 - x0) * 0.6) && d - b >= Math.min(200, (y1 - y0) * 0.5)) { x0 = a; y0 = b; x1 = c; y1 = d; }
}
return { x: Math.round(x0), y: Math.round(y0), w: Math.max(1, Math.round(x1 - x0)), h: Math.max(1, Math.round(y1 - y0)) };
}
function apply() {
timer = 0;
const v = measure(), changed = v.x !== view.x || v.y !== view.y || v.w !== view.w || v.h !== view.h;
Object.assign(view, v);
const s = doc.style;
s.setProperty('--app-x', v.x + 'px'); s.setProperty('--app-y', v.y + 'px'); s.setProperty('--app-w', v.w + 'px'); s.setProperty('--app-h', v.h + 'px');
s.setProperty('--vh1', (v.h / 100).toFixed(2) + 'px');
doc.classList.toggle('short', v.h <= LOW); doc.classList.toggle('tiny', v.h <= 340);
if (changed) for (const f of listeners) f(view);
}
const later = (ms) => { clearTimeout(timer); timer = setTimeout(apply, ms); };
export const onFit = (f) => { listeners.push(f); };
let fresh = false;
const resized = (ms) => { if (io) { fresh = true; io.unobserve(probe); io.observe(probe); } later(io ? Math.max(ms, 150) : ms); };
doc.classList.toggle('standalone', standalone); doc.classList.toggle('embedded', embedded);
apply();
addEventListener('resize', () => resized(0));
addEventListener('orientationchange', () => resized(250));
if (window.visualViewport) { visualViewport.addEventListener('resize', () => resized(0)); visualViewport.addEventListener('scroll', () => later(60)); }
if ('IntersectionObserver' in window) {
probe = document.createElement('div');
probe.setAttribute('aria-hidden', 'true');
probe.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;visibility:hidden;pointer-events:none;z-index:-1';
document.body.appendChild(probe);
const steps = []; for (let i = 0; i <= 200; i++) steps.push(i / 200);
io = new IntersectionObserver((es) => {
const e = es[es.length - 1], r = e.intersectionRect;
seen = e.isIntersecting && r.width > 0 && r.height > 0 ? { left: r.left, top: r.top, right: r.right, bottom: r.bottom } : null;
later(fresh ? 0 : 120); fresh = false;
}, { threshold: steps });
fresh = true; io.observe(probe);
}
export const fsOK = () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
export const isFs = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
export function toggleFs() {
try {
const p = isFs() ? (document.exitFullscreen || document.webkitExitFullscreen).call(document)
: (doc.requestFullscreen || doc.webkitRequestFullscreen).call(doc, { navigationUI: 'hide' });
if (p && p.catch) p.catch(() => {});
} catch (e) { }
}
export const iphoneHint = () => /iPhone|iPod/.test(navigator.userAgent) && !standalone && !embedded && !fsOK();

