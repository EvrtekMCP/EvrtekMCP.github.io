
import { sweep } from './sweep.js?v=1.3.3-sweep1';
import { VERSION } from './config.js?v=1.3.3-sweep1';
import * as ART from './art.js?v=1.3.3-sweep1';
import * as G from './garage.js?v=1.3.3-sweep1';
import * as EM from './emblems.js?v=1.3.3-sweep1';
import * as CB from './classbadges.js?v=1.3.3-sweep1';
import { BODIES } from './carbodies.js?v=1.3.3-sweep1';
import { carById, bodyOf } from './data/cars.js?v=1.3.3-sweep1';
import { foeById } from './data/foes.js?v=1.3.3-sweep1';
import { COURSES } from './courses/index.js?v=1.3.3-sweep1';
import { rank, crest } from './levelui.js?v=1.3.3-sweep1';
import { SlipsUI } from './duel/slipsui.js?v=1.3.3-sweep1';
import { portraitHtml } from './duel/foeart.js?v=1.3.3-sweep1';
import { DUELS, RULES } from './duel/duel.js?v=1.3.3-sweep1';
import { ACTIONS, keyName } from './input.js?v=1.3.3-sweep1';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const ico = (d) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</g></svg>`;
const SCENE = `<svg class="s2sky" viewBox="0 0 240 130" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="s2dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#170934"/><stop offset="0.5" stop-color="#4a1470"/><stop offset="0.82" stop-color="#b4286f"/><stop offset="1" stop-color="#ff6a5a"/></linearGradient></defs>
  <path d="M-80 -60h400v164h-400z" fill="url(#s2dusk)"/><circle cx="146" cy="84" r="50" fill="url(#gSun)"/><path d="M92 74h108M92 82h108M92 90h108M92 98h108" stroke="#8f2470" stroke-width="2.6"/>
  <path d="M-80 104V88l36-12 22 6 28-18 30 14 26-9 30 17 34-14 26 10 34-21 32 17 24-8 28 12 20-6v36z" fill="#2a0f4c"/><path d="M-80 104V97l40-5 38 5 46-8 40 7 52-6 46 7 50-9 48 8 30-3v11z" fill="#1a0936"/>
  <path d="M-80 104h400v40h-400z" fill="#0d0620"/><path d="M-80 104.6h400" stroke="#36f2ff" stroke-width="1.3"/><path d="M-40 130L90 105M50 130L108 105M120 130V105M190 130L132 105M280 130L150 105M-80 110h400M-80 118h400" stroke="#ff3fa4" stroke-width="0.7" opacity="0.4"/></svg>`;
const own = {}, tint = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), m = Math.max(r, g, b, 1), f = (v) => Math.round(255 * (0.32 + 0.68 * v / m)).toString(16).padStart(2, '0'); return '#' + f(r) + f(g) + f(b); };
function ownCar(id, paint) {
const body = bodyOf(id), k = body + paint;
return own[k] || (own[k] = fetch(`art/cars/car-${body}.svg?v=${VERSION}`).then((r) => (r.ok ? r.text() : Promise.reject())).then((t) => {
const was = t.match(/id="ddPaint-[^>]*>\s*<stop offset="0" stop-color="(#[0-9a-fA-F]{6})"/)[1], light = t.match(/fill="none" stroke="(#[0-9a-fA-F]{6})" stroke-width="5"/)[1];
t = t.replace('viewBox="0 0 240 132"', 'viewBox="6 20 228 76"').replace(/<rect [^>]*url\(#gPlate\)[^>]*>/, '').replace(/<g clip-path="url\(#ddIn-.*?<\/g>/, '').replace(/<rect [^>]*url\(#gNeon\)[^>]*>/, '');
if (was.toLowerCase() !== paint.toLowerCase()) t = t.split(light).join(tint(paint)).split(was).join(paint);
const i = new Image(); i.className = 'carbadge'; i.alt = ''; i.draggable = false; i.src = 'data:image/svg+xml,' + encodeURIComponent(t); return i.decode().then(() => i);
}).catch(() => { delete own[k]; const e = document.createElement('span'); e.className = 'carbadge'; e.innerHTML = ART.carSide(BODIES[body] || BODIES.kestrel, paint, 'carside', 'sl' + k.replace(/\W/g, '')); return e; }));
}
export function slots(ui, mode, all, { ago, BIN, CLOCK, again }) {
const paints = {};
const full = all.every((x) => x.filled), last = Math.max(0, ...all.map((x) => (x.filled ? x.last : 0))), lastN = (all.find((x) => x.filled && x.last === last) || {}).n;
const hex = document.documentElement.classList.contains('short') ? 34 : Math.round(3.4 * parseFloat(getComputedStyle(document.documentElement).fontSize)), u = hex / 75;
const badge = (L) => `<span class="slrank" style="margin:${L < 70 ? 0 : Math.round((L < 90 ? 31 : 45) * u - 4)}px ${L < 40 ? 0 : Math.round((38 + Math.min(6, Math.floor(L / 10) - 4) * 4) * u - 6)}px 0">${rank(L, hex)}</span>`;
const card = (x) => {
const usable = mode === 'new' ? !x.filled : x.filled, del = x.filled && (mode === 'continue' || full), ask = ui.delAsk === x.n, main = mode === 'continue' && x.n === lastN;
const num = `<span class="sln">${ART.title(String(x.n), 'slnum', usable ? 'gold2' : 'grey')}</span>`;
if (x.filled) paints[x.n] = G.looksOf(G.loadProgress(x.n), x.car).paint; const car = x.filled ? carById(x.car) : null;
const inner = x.filled
? `<span class="s2art">${SCENE}<span class="s2own" data-n="${x.n}"></span></span>${num}
        <span class="s2top">${badge(x.level)}${x.full ? `<span class="slfull">${SlipsUI.crown(22)}${ART.title('100%', 'slf', 'hot')}</span>` : x.champ ? SlipsUI.crown(24) : ''}</span>
        <span class="s2id">${x.name ? `<span class="slname">${ART.title(x.name, 'slnm', 'pink')}</span>` : ''}<span class="s2car">${ART.title(car.name, x.name ? 's2cn' : 's2cn big', 'chrome')}${CB.badge(x.type, 18)}</span></span>
        <span class="slmeta"><span class="slstars">${EM.star(20)}<b class="num">${x.stars}</b><small class="num">/${COURSES.length * 3}</small></span><span class="sllast">${CLOCK}<b class="num">${ago(x.last)}</b></span></span>`
: `<span class="s2art">${SCENE}<span class="s2ghost">${ART.carSide(BODIES.kestrel, '#000', 'carside', 'sl' + x.n)}</span></span>${num}
        <span class="slempty">${usable ? `<i class="s2plus">${ico('<path d="M12 5v14M5 12h14"/>')}</i>` : ''}${ART.title('EMPTY', 'slet', usable ? 'chrome' : 'grey')}</span>`;
return `<div class="slot ${x.filled ? 'full' : 'empty'} ${usable ? 'go' : 'grey'} ${del ? 'hasdel' : ''} ${ask ? 'ask' : ''} ${main ? 'main' : ''}">
      <button class="slotgo" data-act="slot" data-id="${x.n}" ${usable ? '' : 'disabled'} aria-label="${x.filled ? (x.name ? esc(x.name) + ', level ' : 'Level ') + x.level : 'Empty'}">${inner}</button>
      ${del ? `<button class="btn small slotdel ${ask ? 'primary' : ''}" data-act="slotdel" data-id="${x.n}" aria-label="${ask ? 'Sure?' : 'Delete'}">${ask ? 'Sure?' : BIN}</button>` : ''}</div>`;
};
ui.el.innerHTML = `<div class="slotsheet s2${again ? ' again' : ''}">${ART.title(mode === 'new' ? 'NEW GAME' : 'CONTINUE', 's2h')}
    <div class="slotrow ${all.some((x) => x.filled && (mode === 'continue' || full)) ? 'dels' : ''}">${all.map(card).join('')}</div>
    <div class="pfoot"><button class="btn back" data-act="tostart" data-back>Back</button></div></div>`;
for (const x of all) if (x.filled) { const box = ui.el.querySelector(`.s2own[data-n="${x.n}"]`); ownCar(x.car, paints[x.n]).then((e) => { if (box.isConnected) box.append(e.cloneNode(true)); }); }
}
export function pause(ui, { fs, trophy, ver }) {
const g = ui.g, c = g.course, D = ui.duel, slips = D.active && D.slips;
let state;
if (D.active && D.leg) {
const F = foeById(DUELS[c.id].foe), L = D.leg.lead(), side = L > RULES.dead ? 'up' : L < -RULES.dead ? 'down' : 'level';
state = `<div class="pduel ${side}" style="--c1:${F.c1};--c2:${F.c2}">${portraitHtml(F, 'fport')}<div>${SlipsUI.who(F, 'pfoe')}<span class="plead">${side === 'level' ? '<b>LEVEL</b>' : `<b class="num">${side === 'up' ? '+' : '&minus;'}${Math.round(Math.abs(L))}<i>m</i></b><small>${side === 'up' ? 'AHEAD' : 'BEHIND'}</small>`}</span></div></div>`;
} else {
const t = Math.round(g.score.total), lines = [...c.stars, c.degenerate], n = lines.findIndex((v) => t < v), at = n > 0 ? lines[n - 1] : 0, deg = ART.degenerateBadge('pdeg');
const mark = (i) => (i === 3 ? deg : `<span class="pst">${ART.star(true, 18).repeat(i + 1)}</span>`);
state = `<div class="prun"><div class="pnow"><span class="pgot">${[0, 1, 2].map((i) => ART.star(t >= c.stars[i], 24)).join('')}</span><b class="num">${fmt(t)}</b></div>
      ${n < 0 ? `<div class="pmax">${deg}${ART.title('DEGENERATE', 'pmx', 'gold')}</div>` : `<div class="pto"><span class="pbar"><i style="width:${Math.max(t > at ? 3 : 0, 100 * (t - at) / (lines[n] - at)).toFixed(1)}%"></i></span>${mark(n)}<b class="num">${fmt(lines[n])}</b></div>`}</div>`;
}
return `<div class="pause panel pcard"><div class="phead"><button class="icon-btn achbtn" data-act="ach" data-from="pause" aria-label="Achievements">${trophy}</button>${ART.title('PAUSED')}${fs}</div>
    <div class="pwhere">${crest(c.region, 34)}${ART.title(c.name, 'pcn', 'cyan')}</div>${state}
    <div class="pbtns${slips ? ' stk' : ''}"><button class="btn primary" data-act="resume" data-back>Resume</button>${slips ? '' : '<button class="btn" data-act="restart">Restart</button><button class="btn" data-act="pcourses">Courses</button>'}
    <button class="btn" data-act="settings" data-from="pause">Settings</button>${slips ? ui.quitHold() : '<button class="btn" data-act="quit">Quit</button>'}</div>${ver}</div>`;
}
const TABS = [
['drive', 'Drive', '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2"/><path d="M3.8 10.5L10 11.6M20.2 10.5L14 11.6M12 14v6.4"/>'],
['pic', 'Picture', '<rect x="3" y="5" width="18" height="12.5" rx="2"/><path d="M3.5 15l5-4.5 3.5 3 3-2.5 5.5 4M9 21h6"/><circle cx="16.3" cy="8.8" r="1.2"/>'],
['sound', 'Sound', '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/>'],
['you', 'Player', '<path d="M4 15.5A8 8 0 0 1 20 13v3.5a2 2 0 0 1-2 2H7a3 3 0 0 1-3-3zM20 12.5h-6.5a2 2 0 0 0-2 2v.5h8.5"/>'],
['new', 'New', '<path d="M12 3l2.2 6.3L20.5 12l-6.3 2.4L12 21l-2.2-6.6L3.5 12l6.3-2.7z"/>'],
];
const ROW = { Quality: 'pic', 'Car reflections': 'pic', 'World detail': 'pic', 'Tire smoke': 'pic', 'Zone colours': 'pic', 'FPS readout': 'pic', Sound: 'sound', 'Engine sound': 'sound', Name: 'you', Tips: 'you', Progress: 'you', 'What\u2019s new': 'new' };
const DEF = { smoke: 'full', palette: 'neon', ghost: 'true', fps: 'false', pressure: 'auto' };
const SAY = {
quality: { auto: 'Holds 60 fps', low: 'Runs fastest', med: 'Sharp, no glow', high: 'The full glow', ultra: 'For a big graphics card' },
reflect: { off: 'Bare paint, runs fastest', course: 'One view per course', live: 'Street lamps roll by' },
world: { classic: 'The old look', full: 'More on the roadside' }, smoke: { full: 'All of it', less: 'Thinner clouds', min: 'Easiest on a phone' },
palette: { neon: 'House colours', safe: 'Colour-blind safe' }, ghost: { true: 'Race your best run', false: 'Road to yourself' }, cam: { close: 'On its bumper', chase: 'The usual', far: 'The whole slide' },
engineSound: { newplus: 'The fullest', new: 'Built from the pulses', recorded: 'Real tape, KESTREL only', classic: 'Day one' },
};
const sel = (d) => `[data-act="${d.act}"]` + ['key', 'val', 'a', 'k', 'tab'].map((k) => (d[k] !== undefined ? `[data-${k}="${d[k]}"]` : '')).join('');
export function settingsWas(ui) {
if (ui.name !== 'settings') { ui.setTops = {}; return null; }
ui.g.input.capturing = null;
const b = ui.el.querySelector('.pbody'), f = document.activeElement, i = ui.el.querySelector('#pname'); if (b) (ui.setTops ||= {})[ui.setTab] = b.scrollTop;
return { open: [...ui.el.querySelectorAll('.ib[aria-expanded="true"]')].map((x) => x.closest('.opt').dataset.row), focus: f && f.dataset && f.dataset.act && ui.el.contains(f) ? sel(f.dataset) : null, typed: i && i.value !== i.defaultValue ? [i.defaultValue, i.value] : null };
}
export function settings(ui, was) {
const root = ui.el.querySelector('.sheet'), body = root.querySelector('.pbody'), rows = [...body.querySelectorAll(':scope > .opt')], panes = {};
root.classList.add('setx'); if (was) root.classList.add('again');
for (const o of rows) {
const lab = o.querySelector('label'), name = lab.textContent.trim(), cap = o.querySelector('.note.cap .ib') ? o.querySelector('.ib').parentNode : null, more = o.querySelector('.note.more'), seg = o.querySelector('.seg');
o.dataset.row = name; const t = o.dataset.tab || ROW[name] || 'drive'; (panes[t] ||= []).push(o);
if (seg && !seg.querySelector('.on')) { const k = seg.firstElementChild.dataset.key, d = seg.querySelector(`[data-val="${o.dataset.def ?? DEF[k]}"]`); if (d) d.classList.add('on'); }
const on = seg && seg.querySelector('.on'), say = on && SAY[on.dataset.key] && SAY[on.dataset.key][on.dataset.val];
if (cap && say) cap.firstChild.textContent = say;
const head = document.createElement('div'); head.className = 'ol'; o.prepend(head); head.append(lab); if (cap) head.append(cap); if (more) o.append(more);
if (seg) for (const b of seg.children) b.setAttribute('aria-pressed', String(b.classList.contains('on')));
}
for (const b of body.querySelectorAll('[data-key="palette"]')) b.insertAdjacentHTML('afterbegin', `<i class="zsw ${b.dataset.val}"></i>`);
{ const b = body.querySelector('[data-act="tips-again"]'); if (b) b.textContent = b.disabled ? 'Basics up next' : 'Start over'; }
for (const i of body.querySelectorAll('[data-vol]')) { i.insertAdjacentHTML('afterend', '<output class="num"></output>'); vol(i); }
const km = body.querySelector('.keymap');
if (km) {
const o = km.closest('.opt'); o.querySelector('.note.cap .ib').previousSibling.textContent = 'Arrows drive too';
o.querySelector('.note.more').textContent = 'The arrows, E (nitrous), P (pause) and Shift (reset) work too, until you give one of them another job. Esc always pauses. A gamepad works as well: left stick, triggers, A handbrake, B nitrous, Y reset' + (sweep('camview') ? ', LB camera.' : '.');
const c = o.querySelector('[data-act="keys-reset"]').parentNode; o.querySelector('.keys').append(c); panes.drive.sort((a, b) => (b === o) - (a === o));
}
if (!panes[ui.setTab]) ui.setTab = 'drive';
const tabs = TABS.filter(([id]) => panes[id]);
body.innerHTML = '';
for (const [id] of tabs) { const p = document.createElement('div'); p.className = 'setpane'; p.dataset.pane = id; p.append(...panes[id]); body.append(p); }
body.insertAdjacentHTML('beforebegin', `<div class="setrail tabs" role="tablist">${tabs.map(([id, n, d]) => `<button class="tab" role="tab" data-act="stab" data-tab="${id}">${ico(d)}<span>${n}</span></button>`).join('')}</div>`);
root.querySelector('.setrail').append(root.querySelector('.pfoot'));
if (was) for (const n of was.open) { const o = body.querySelector(`.opt[data-row="${n}"]`), m = o && o.querySelector('.note.more'); if (m) { m.hidden = false; o.querySelector('.ib').setAttribute('aria-expanded', 'true'); } }
settingsTab(ui, ui.setTab);
{ const i = was && was.typed && body.querySelector('#pname'); if (i && i.defaultValue === was.typed[0]) i.value = was.typed[1]; }
if (was && was.focus) { const f = ui.el.querySelector(was.focus); if (f) f.focus({ preventScroll: true }); }
}
export function settingsTab(ui, id, from = null) {
const b = ui.el.querySelector('.setx .pbody'); if (!b) return;
if (from) (ui.setTops ||= {})[from] = b.scrollTop;
if (ui.g.input.capturing) { ui.g.input.capturing = null; caps(ui); }
ui.setTab = id;
{ const e = b.querySelector('[data-act="reset-progress"][data-sure]'); if (e) { delete e.dataset.sure; e.textContent = 'Erase my progress'; } }
for (const p of b.children) p.hidden = p.dataset.pane !== id;
for (const t of ui.el.querySelectorAll('.setrail .tab')) { const on = t.dataset.tab === id; t.classList.toggle('on', on); t.setAttribute('aria-selected', String(on)); }
b.scrollTop = (ui.setTops && ui.setTops[id]) || 0;
}
export function vol(i) { const p = Math.round(Number(i.value) * 100), o = i.parentNode.querySelector('output'); i.style.setProperty('--v', p + '%'); if (o) o.textContent = p + '%'; }
const caps = (ui) => { for (const b of ui.el.querySelectorAll('[data-act="rebind"]')) { b.textContent = keyName(ui.g.input.keysFor(b.dataset.a)[0]); b.classList.remove('wait'); } };
const NOT = /^(Tab|Enter|NumpadEnter|Backquote|F\d+|(Control|Alt|Meta|OS)(Left|Right)?|ContextMenu|CapsLock|NumLock|ScrollLock|PrintScreen)$/;
export function rebind(ui, a) {
const g = ui.g, inp = g.input, cap = (x) => ui.el.querySelector(`[data-act="rebind"][data-a="${x}"]`), busy = cap(a) && cap(a).classList.contains('wait');
inp.capturing = null; caps(ui); if (busy || !cap(a)) return;
cap(a).textContent = 'Press a key'; cap(a).classList.add('wait');
const hear = (code) => {
if (code && NOT.test(code) && cap(a)) { const c = cap(a); c.classList.remove('no'); void c.offsetWidth; c.classList.add('no'); inp.capture(hear); return; }
const lit = [];
if (code) {
const own = (x) => inp.keysFor(x)[0], ids = ACTIONS.map((x) => x[0]), other = ids.find((x) => x !== a && own(x) === code);
let mine = own(a); if (other && (!mine || mine === 'Escape')) mine = [...(mine ? [] : [ACTIONS.find((x) => x[0] === other)[2]]), 'KeyP', 'KeyO', 'KeyL', 'KeyK', 'KeyJ', 'KeyU', 'KeyI', 'KeyY', 'KeyT'].find((k) => k !== code && !ids.some((x) => own(x) === k));
g.setSetting('keys', Object.assign({}, g.settings.keys, { [a]: code }, other ? { [other]: mine } : null)); lit.push(a); if (other) lit.push(other);
}
caps(ui); for (const x of lit) { const b = cap(x); if (b) { b.classList.remove('lit'); void b.offsetWidth; b.classList.add('lit'); } }
};
inp.capture(hear);
}
const LOCK = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 9.5A11.5 11.5 0 1 1 4.6 17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M7.6 3.6V10h6.2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><rect x="11" y="15" width="10" height="7.6" rx="1.6" fill="currentColor"/><path d="M13 15v-2a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
let upT = 0;
export function upright(on) {
const el = document.getElementById('rotate'), was = el.classList.contains('up2');
if (!on) { if (was) { clearTimeout(upT); upT = 0; el.classList.remove('late'); } return; }
if (!was) {
el.classList.add('up2'); const art = document.querySelector('img.boot-paint'), tab = Math.min(innerWidth, innerHeight) >= 600, w = tab ? 60 : 44, h = tab ? 82 : 88, x = 60 - w / 2, y = 60 - h / 2;
el.innerHTML = `<img class="uart" src="${art ? art.currentSrc || art.src : ''}" alt="" draggable="false"><div class="utop"><img class="uwm${sweep('logoglow') ? ' pad' : ''}" src="art/wordmark${sweep('logoglow') ? '-glow' : ''}.svg?v=1.3.3-sweep1" alt="DEGEN DRIFT" draggable="false"><div class="boot-tag">GRIP IS FOR QUITTERS.</div></div>
      <div class="ulow"><svg class="uturn" viewBox="0 0 120 120" aria-hidden="true"><defs><clipPath id="upc"><rect x="${x + 3}" y="${y + 3}" width="${w - 6}" height="${h - 6}" rx="5"/></clipPath></defs>
        <g class="uarc" fill="none" stroke="#36f2ff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M103 32A52 52 0 0 0 80 12M80 12l9.5-1.6M80 12l4.6 8.4"/><path d="M17 88A52 52 0 0 0 40 108M40 108l-9.5 1.6M40 108l-4.6-8.4"/></g>
        <g class="uph"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#0d0620" stroke="#fff" stroke-width="3.4"/>
          <g clip-path="url(#upc)"><g class="uscr" transform="rotate(90 60 60)"><rect x="10" y="10" width="100" height="100" fill="#2a1052"/><circle cx="74" cy="60" r="14" fill="url(#gSun)"/><path d="M10 66h100v44H10z" fill="#0b0518"/><path d="M52 66L30 92M66 66L88 92" stroke="#ff3fa4" stroke-width="1.6"/>
            <path d="M50 78v-5.5l3.4-6h13.2l3.4 6V78z" fill="#8a3cff" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/><path d="M52.5 73.4h3.4M64.1 73.4h3.4" stroke="#ff4f6a" stroke-width="2" stroke-linecap="round"/><path d="M52 79.5h4M64 79.5h4" stroke="#0a0612" stroke-width="3" stroke-linecap="round"/></g></g>
          ${tab ? '' : `<path d="M54 ${y + 6}h12" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>`}</g></svg>
        ${ART.title('TURN IT SIDEWAYS', 'uword')}<div class="ulock"><span>${LOCK}<b>Rotation locked?</b></span></div></div>`;
}
if (!upT) upT = setTimeout(() => el.classList.add('late'), 5000);
}

