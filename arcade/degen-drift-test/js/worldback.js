
import { VERSION } from './config.js?v=1.4.2-smooth1';
const NIGHT = { harbour: '#1a0f3e', canyon: '#2b0d42', mountain: '#0a0d30', neon: '#160a34', summit: '#2a1454', caldera: '#1a0814', starway: '#0b0830' };
const got = new Map();
const picture = (id) => { if (!got.has(id)) got.set(id, fetch(`art/regions/back-${id}.svg?v=${VERSION}`).then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status))))).catch((e) => { got.delete(id); throw e; })); return got.get(id); };
let el = null, up = null, timer = 0;
function lay(id, text) {
if (up !== id) return;
const S = new DOMParser().parseFromString(text, 'image/svg+xml').documentElement, box = S.getAttribute('viewBox');
el.innerHTML = ['far', 'mid', 'near'].map((k) => `<svg class="wb-${k}" viewBox="${box}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"></svg>`).join('');
const L = el.children; L[0].append(document.importNode(S.querySelector('defs'), true));
['far', 'mid', 'near'].forEach((k, i) => L[i].append(document.importNode(S.getElementById(k), true)));
requestAnimationFrame(() => requestAnimationFrame(() => { if (up === id) el.classList.add('in'); }));
}
export function show(id, card = false) {
clearTimeout(timer);
if (!el) { el = document.createElement('div'); el.id = 'worldback'; document.getElementById('screen').before(el); }
el.classList.add('up'); el.classList.toggle('card', card);
if (up === id) return;
up = id; el.classList.remove('in'); el.innerHTML = ''; el.dataset.world = id; el.style.background = NIGHT[id] || '#120830';
picture(id).then((t) => lay(id, t), () => { });
}
export function hide() { clearTimeout(timer); if (up) timer = setTimeout(() => { up = null; el.classList.remove('up', 'in'); el.innerHTML = ''; }, 0); }

