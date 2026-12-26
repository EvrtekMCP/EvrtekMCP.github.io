
import { sweep } from './sweep.js?v=1.4.2-smooth1';
const page = typeof window !== 'undefined' && typeof document !== 'undefined', root = page ? document.documentElement : null;
let S = {};
const RM = /prefers-reduced-motion\s*:\s*reduce/, CALM = page && sweep('calm'), real = page && window.matchMedia ? window.matchMedia.bind(window) : null, sys = CALM && real ? real('(prefers-reduced-motion: reduce)') : null;
const own = () => (S.motion === 'calm' || S.motion === 'full' ? S.motion : null), heard = new Set(), text = new Map();
export const calm = () => !!CALM && (own() ? own() === 'calm' : !!(sys && sys.matches));
if (CALM && sys) {
window.matchMedia = (q) => {
if (!RM.test(q)) return real(q);
const on = (a, f) => { if (f) heard.add(f); }, off = (a, f) => heard.delete(f);
return { media: q, get matches() { return calm(); }, onchange: null, addEventListener: on, removeEventListener: off, addListener: (f) => on('change', f), removeListener: (f) => off('change', f), dispatchEvent: () => true };
};
sys.addEventListener('change', () => tell());
}
function rules(list) {
for (const r of list) {
if (r.media && (text.has(r) || RM.test(r.media.mediaText))) {
if (!text.has(r)) text.set(r, r.media.mediaText);
const was = text.get(r), now = own() ? was.replace(/\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)/g, own() === 'calm' ? '(min-width: 0px)' : '(max-width: 0px)') : was;
if (r.media.mediaText !== now) r.media.mediaText = now;
}
if (r.cssRules && r.cssRules.length) rules(r.cssRules);
}
}
let eyes = null;
function sheets() {
if (!own() && !text.size) return;
for (const s of document.styleSheets) try { rules(s.cssRules); } catch (e) { }
if (!eyes && window.MutationObserver) { eyes = new MutationObserver((L) => { for (const m of L) for (const n of m.addedNodes) if (n.nodeName === 'LINK') n.addEventListener('load', sheets); else if (n.nodeName === 'STYLE') sheets(); }); eyes.observe(document.head, { childList: true }); }
}
function tell() { root.classList.toggle('calm', calm()); sheets(); for (const f of [...heard]) try { f({ matches: calm() }); } catch (e) { } }
const UNITS = page && sweep('units'), MI = 0.621371;
const HOME = /^(America\/(New_York|Detroit|Kentucky|Indiana|Louisville|Fort_Wayne|Indianapolis|Chicago|Menominee|North_Dakota|Denver|Boise|Phoenix|Los_Angeles|Anchorage|Juneau|Sitka|Metlakatla|Yakutat|Nome|Adak)|Pacific\/Honolulu|US\/|Europe\/(London|Belfast|Jersey|Guernsey|Isle_of_Man)|GB)/;
let home = null;
const homeMiles = () => { if (home === null) try { home = /^en-(US|GB)$/i.test(navigator.language || '') && HOME.test(Intl.DateTimeFormat().resolvedOptions().timeZone || ''); } catch (e) { home = false; } return home; };
export const mph = () => !!UNITS && (S.units ? S.units === 'mph' : homeMiles());
export const spd = (kmh) => (mph() ? kmh * MI : kmh);
export const KMH = () => (mph() ? 'MPH' : 'KM/H');
export const kmh = () => (mph() ? 'mph' : 'km/h');
export const unitOf = (f) => (f.unit === 'km/h' ? kmh() : f.unit), figOf = (f, v) => (v != null && f.unit === 'km/h' ? spd(v) : v);
export const nameOf = (f) => (mph() ? { '0-160': '0-100', '100-0': '62-0' }[f.name] || f.name : f.name);
export const goalOf = (s) => (mph() ? s.replace(/(\d+) km\/h/g, (m, n) => Math.round(n * MI) + ' mph') : s);
export const lefty = () => !!(page && S.gas === 'left' && sweep('lefty') && root.classList.contains('lefty'));
export function thumbs(s) { if (page && sweep('lefty')) root.classList.toggle('lefty', s.gas === 'left'); }
const SWAP = { l: 'r', r: 'l', m: 'm' };
export const side = (at) => (lefty() ? SWAP[at] : at);
export const otherHand = (s) => (lefty() ? s.replace(/\b(left|right)\b/gi, (m) => { const o = m.toLowerCase() === 'left' ? 'right' : 'left'; return m === m.toUpperCase() ? o.toUpperCase() : m[0] < 'a' ? o[0].toUpperCase() + o.slice(1) : o; }) : s);
export const flip = (svg, w) => (lefty() ? `<g transform="translate(${w} 0) scale(-1 1)">${svg}</g>` : svg);
export function use(settings) { S = settings; if (page && (CALM && (own() || (sys && sys.matches)))) tell(); }
export function set(g, k) {
if (k === 'motion' && CALM) { tell(); if (g.near) g.near._still = undefined; }
if (k === 'units' && UNITS) { if (g.hud.units) g.hud.units(); if (g.world && g.world.cams) g.world.cams.redraw(); }
}
const car = 'M-6 0V-4.2L-4.6 -5L-3.2 -8.4H3.2L4.6 -5L6 -4.2V0H3.6V-1.2H-3.6V0Z';
const shook = `<svg class="axi" viewBox="0 0 30 18" aria-hidden="true"><g fill="currentColor"><path transform="translate(15 15) rotate(-9) scale(1.25)" d="${car}"/></g><path d="M4.5 4.5q-3 4.5 0 9M25.5 4.5q3 4.5 0 9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" opacity="0.75"/></svg>`;
const level = `<svg class="axi" viewBox="0 0 30 18" aria-hidden="true"><path fill="currentColor" transform="translate(15 14) scale(1.25)" d="${car}"/><path d="M3 16.4H27" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" opacity="0.75"/></svg>`;
const phone = (left) => `<svg class="axi axp" viewBox="0 0 46 24" aria-hidden="true"><rect x="1" y="1" width="44" height="22" rx="4.5" fill="rgba(8,4,20,0.75)" stroke="currentColor" stroke-width="1.6"/><g${left ? ' transform="translate(46 0) scale(-1 1)"' : ''}><circle cx="11" cy="15" r="4.6" fill="none" stroke="#36f2ff" stroke-width="1.8"/><circle cx="11" cy="15" r="1.7" fill="#36f2ff"/><rect x="34.5" y="8.5" width="7" height="11.5" rx="2.2" fill="#5dffb0"/><circle cx="29.6" cy="17" r="2.6" fill="#f4efff"/><circle cx="26.6" cy="10.4" r="2.6" fill="#ffb347"/></g></svg>`;
const row = (tab, name, key, on, opts) => `<div class="opt axo" data-tab="${tab}"><label>${name}</label><div><div class="seg">${opts.map(([v, l, i]) => `<button class="${v === on ? 'on' : ''}" data-act="set" data-key="${key}" data-val="${v}">${i || ''}${l}</button>`).join('')}</div></div></div>`;
export const driveRows = (touch) => (touch && sweep('lefty') ? row('drive', 'Thumbs', 'gas', S.gas === 'left' ? 'left' : 'right', [['right', 'Gas right', phone(false)], ['left', 'Gas left', phone(true)]]) : '')
+ (UNITS ? row('drive', 'Speed', 'units', mph() ? 'mph' : 'kmh', [['kmh', 'KM/H'], ['mph', 'MPH']]) : '');
export const pictureRows = () => (CALM ? row('pic', 'Motion', 'motion', calm() ? 'calm' : 'full', [['full', 'Full', shook], ['calm', 'Calm', level]]) : '');
export function place(ui) { const at = [...ui.el.querySelectorAll('.opt')].find((o) => /^Steering$/.test(o.querySelector('label').textContent.trim())); if (at) at.after(...ui.el.querySelectorAll('.axo[data-tab="drive"]')); }
const num = (e) => (e ? e.textContent.replace(/[^\d]/g, '') : ''), say = (e, t) => { if (e && t) e.setAttribute('aria-label', t.replace(/\s+/g, ' ').trim()); };
const cr = (n) => (n ? `, ${Number(n).toLocaleString('en-US')} credits` : ''), T = (e) => (e ? (e.querySelector('[aria-label]') && !e.textContent.trim() ? e.querySelector('[aria-label]').getAttribute('aria-label') : e.textContent) : '').trim();
let said = null;
export function speak(ui, nameOfCar, was) {
if (!page || !sweep('spoken')) return;
const el = ui.el;
for (const s of el.querySelectorAll('.opt .seg')) {
const l = s.closest('.opt').querySelector('label'); if (!l) continue;
s.setAttribute('role', 'radiogroup'); say(s, l.textContent);
for (const b of s.children) { b.setAttribute('role', 'radio'); b.removeAttribute('aria-pressed'); b.setAttribute('aria-checked', String(b.classList.contains('on'))); }
}
for (const b of el.querySelectorAll('.keymap [data-act="rebind"]')) if (b.previousElementSibling) { const n = b.previousElementSibling; n.id = 'kn-' + b.dataset.a; b.id = 'kb-' + b.dataset.a; b.setAttribute('aria-labelledby', `${n.id} ${b.id}`); }
for (const b of el.querySelectorAll('.tabs .tab:not([role])')) b.setAttribute('aria-pressed', String(b.classList.contains('on')));
for (const b of el.querySelectorAll('[data-act="buy"], [data-act="buycos"]')) {
const r = b.closest('.part') || b.parentNode, h = r.querySelector('.pnext, .nextname, h3'), p = r.querySelector('.price .num, .num');
if (/^(Fit|Buy|\W?\d)/.test(b.textContent.trim())) say(b, b.disabled && num(b) ? `${T(h)}${cr(num(p))}, ${Number(num(b)).toLocaleString('en-US')} short` : `${b.textContent.trim()} ${T(h)}${cr(num(p))}`);
}
for (const b of el.querySelectorAll('[data-act="buycar"], [data-act="drivecar"], [data-act="sellcar"]')) {
const n = nameOfCar(b.dataset.car), p = b.parentNode.querySelector(':scope > .num');
if (b.dataset.act === 'buycar') say(b, b.disabled ? `${n}${cr(num(p))}, ${Number(num(b)).toLocaleString('en-US')} short` : `Buy ${n}${cr(num(p))}`);
else if (b.dataset.act === 'sellcar') say(b, `${/Sure/.test(b.textContent) ? 'Sure? Sell' : 'Sell'} ${n}${cr(num(b.querySelector('.num')))}`);
else if (/^Drive$/i.test(b.textContent.trim())) say(b, `Drive ${n}`);
}
for (const b of el.querySelectorAll('.swatches .sw')) { const t = b.querySelector('.tag'); say(b, `${b.title}${t ? cr(num(t)) : ''}`); b.setAttribute('aria-pressed', String(b.classList.contains('on') || b.classList.contains('try'))); }
for (const b of el.querySelectorAll('.gcar.cur')) b.setAttribute('aria-current', 'true');
if (was && !(document.activeElement && document.activeElement.matches('[role="radio"]'))) {
const b = el.querySelector(`[role="radio"][data-key="${was}"][aria-checked="true"]`); if (!b) return;
if (!said) { said = document.createElement('div'); said.className = 'axsaid'; said.setAttribute('role', 'status'); document.body.append(said); }
said.textContent = ''; setTimeout(() => { said.textContent = `${b.parentNode.getAttribute('aria-label')}: ${b.textContent.trim()}`; }, 60);
}
}

