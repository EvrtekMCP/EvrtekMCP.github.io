
import * as G from '../garage.js?v=1.5.4';
import * as S from './slips.js?v=1.5.4';
import * as ART from '../art.js?v=1.5.4';
import * as EM from '../emblems.js?v=1.5.4';
import * as CB from '../classbadges.js?v=1.5.4';
import { BODIES } from '../carbodies.js?v=1.5.4';
import { CATEGORIES } from '../data/upgrades.js?v=1.5.4';
import { carById, bodyOf } from '../data/cars.js?v=1.5.4';
import { FOES, foeById } from '../data/foes.js?v=1.5.4';
import { COURSES, STAR_MAX } from '../courses/index.js?v=1.5.4';
import { heroHtml, portraitHtml } from './foeart.js?v=1.5.4';
import { rivalTag, stampImg, rank, starLock } from '../levelui.js?v=1.5.4';
import { emit, tally, count } from '../career.js?v=1.5.4';
import { sweep } from '../sweep.js?v=1.5.4';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
const HOLD_MS = 1100;
const byTap = (g) => !!(g.input && g.input.touch) && !(g.nav && g.nav.on);
export const HWORD = (g, hold, tap) => (byTap(g) ? tap : hold);
export const HBAR = () => (sweep('holdbtn') ? '<b class="hclip"><i></i></b>' : '<i></i>');
let FT = null, asking = null;
export const lettering = () => asking || (asking = import('./foetype.js?v=1.5.4').then((m) => m.ready.then(() => { FT = m; for (const e of document.querySelectorAll('.ftslot')) { const F = foeById(e.dataset.foe); if (F) e.outerHTML = m.compact(F, e.dataset.cls); } return m; })).catch(() => { asking = null; return null; }));
export function foeName(F, cls = '', tone = 'hot') { if (FT) return FT.compact(F, cls); lettering(); return `<span class="ftslot" style="display:contents" data-foe="${F.id}" data-cls="${cls}">${ART.title(F.who, cls, tone)}</span>`; }
export const SLIP = (px = 18, cls = '') => `<svg class="slipic ${cls}" viewBox="0 0 24 24" width="${px}" height="${px}" aria-hidden="true"><g transform="rotate(-9 12 12)"><path d="M5 2h14v20H5z" fill="#ff8ac6" stroke="#2a0a20" stroke-width="1.3"/><path d="M5 2h14v4H5z" fill="#ff3fa4"/><path d="M7.5 9h9M7.5 12h6M7.5 15h9" stroke="#7a1450" stroke-width="1.5"/><path d="M8 19c2-2.4 2.6 1 4-.6s2 .4 4-1" stroke="#2a0a20" stroke-width="1.2" fill="none"/></g></svg>`;
export const CARIC = (px = 18, cls = '') => `<svg class="caric ${cls}" viewBox="0 0 24 14" width="${px}" height="${Math.round(px * 14 / 24)}" aria-hidden="true"><path d="M1.5 10.6V8.1l2.4-.7 3.6-3.6h7.6l3.8 3.4 3.4.7.2 2.7z" fill="currentColor"/><path d="M8.4 5h3.2v2.6H6z M12.6 5h2.2l2.6 2.6h-4.8z" fill="#14062a" opacity="0.55"/><circle cx="6.6" cy="10.9" r="2.3" fill="#14062a" stroke="currentColor" stroke-width="1.4"/><circle cx="17.6" cy="10.9" r="2.3" fill="#14062a" stroke="currentColor" stroke-width="1.4"/></svg>`;
export const TICK = (px = 14, cls = '') => `<svg class="tick ${cls}" viewBox="0 0 16 16" width="${px}" height="${px}" aria-hidden="true"><path d="M2.5 8.6l3.6 3.6 7.4-8.2" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const UP = (px = 18) => `<svg class="upic" viewBox="0 0 16 16" width="${px}" height="${px}" aria-hidden="true"><path d="M8 2.5l5 5.2H9.8V14H6.2V7.7H3z" fill="currentColor"/></svg>`;
export function needHtml(v, floor) {
const top = Math.max(floor * 1.6, v * 1.08), at = (x) => Math.min(100, 100 * x / top).toFixed(1), ok = v >= floor;
return `<div class="stneed ${ok ? 'ok' : 'short'}"><div class="snum"><small>YOUR CAR</small><b class="num">${fmt(v)}</b></div>
    <div class="sgauge"><span class="sgbar"><i style="width:${at(v)}%"></i></span><em style="left:${at(floor)}%"></em><small style="left:${at(floor)}%">MIN</small></div>
    <div class="snum need"><small>NEEDS</small><b class="num">${fmt(floor)}</b></div><span class="sverd">${ok ? TICK(26) : EM.lock(24)}</span></div>`;
}
export const minChip = (p, F) => { const ok = S.fitFor(p, F).length > 0; return `<span class="bmin ${ok ? 'ok' : 'short'}">${CARIC(20)}<small>MIN</small><b class="num">${fmt(F.floor)}</b>${ok ? TICK(12) : EM.lock(12)}</span>`; };
export function bossCard(p, F, starN, tint) {
const c = COURSES.find((x) => x.id === F.course), lock = G.courseLock(p, c, starN), won = S.beaten(p, F.id), owed = S.owed(p, F), C = carById(F.car.id);
const six = F.boss ? FOES.filter((f) => !f.boss) : [];
const mine = S.defaultStake(p, F), [on, all] = partsOn(p, mine, true);
const chips = won ? `<span class="bwon">${SlipsUI.crown(15)}<b>REMATCH</b></span>`
: `<span class="bstake">${SLIP(13)}<small>AT STAKE</small>${ART.carSide(BODIES[bodyOf(mine)], G.looksOf(p, mine).paint, 'carside', 'bs' + F.id)}<b class="num">PARTS ${on}/${all}</b></span>${minChip(p, F)}`;
const state = lock ? starLock(lock, 'verdict')
: owed.length ? `<span class="bowed">${EM.lock(14)}${six.map((f) => `<i class="${S.beaten(p, f.id) ? 'got' : ''}">${rivalTag(f.id, 22)}</i>`).join('')}<b class="num">${six.length - owed.length}/${six.length}</b></span>`
: `<span class="bcar">${ART.title(C.name, 'bcarn')}${CB.badge(C.type, 13)}</span>`;
return `<button class="ccard bosscard ${lock ? 'locked' : ''} ${won ? 'won' : ''} ${owed.length ? 'owed' : ''} ${F.boss ? 'final' : ''}" data-act="boss" data-foe="${F.id}" aria-label="${esc(F.who)}" style="--tint:${tint};--c1:${F.c1};--c2:${F.c2}">
      <span class="bstage">${portraitHtml(F, 'fport bport')}<span class="bprize">${ART.carSide(BODIES[bodyOf(C.id)], C.look.paint, 'carside', 'bc' + F.id)}</span>${won ? `<span class="bcrown">${SlipsUI.crown(28)}</span>` : ''}</span>
      <span class="cnum bnum">${F.boss ? 'FINAL BOSS' : 'BOSS'}</span>
      ${foeName(F, 'bname')}
      <span class="btitle">${esc(F.title)}</span>
      <span class="bchips">${chips}</span>
      <span class="bstate">${state}</span>
    </button>`;
}
function partsOn(p, id, own) {
const q = own ? p : { cars: {}, garage: [id], car: id }, st = G.carState(q, id);
let on = 0, all = 0; for (const cat of CATEGORIES) { const m = G.maxLevel(id, cat.id); all += m; on += Math.min(m, st.levels[cat.id] || 0); }
return [on, all];
}
function carCard(p, id, own, value, cls, who) {
const c = carById(id), q = own ? p : { cars: {}, garage: [id], car: id }, lk = G.looksOf(own ? p : q, id), [on, all] = partsOn(p, id, own);
return `<div class="slcard ${cls}"><div class="slwho">${who}</div>${ART.carSide(BODIES[bodyOf(id)], lk.paint, 'carside', cls + id)}
    <div class="slname2">${ART.title(c.name, 'slcn')}${CB.badge(c.type, 15)}</div>
    <div class="slval num">${fmt(value)}</div>
    <div class="slbits"><span class="chip">RATING ${G.rating(q, id, own)}</span><span class="chip slparts"><i style="width:${Math.round(100 * on / Math.max(1, all))}%"></i><b>PARTS ${on}/${all}</b></span>${c.prize ? '<span class="chip one">ONE OF ONE</span>' : ''}</div></div>`;
}
export class SlipsUI {
constructor(ui) { this.ui = ui; this.g = ui.g; this.armed = null; this.stake = null; this.seen = null; this.el = null; }
open(foeId) {
const p = this.g.progress, sl = S.slipsOf(p), F = foeById(foeId);
if (G.courseLock(p, COURSES.find((c) => c.id === F.course))) { this.table(foeId); return; }
if (S.beaten(p, foeId)) { this.armed = null; this.ui.launch('duel', 'duel'); return; }
emit('slips', { p, foe: foeId, how: 'open' });
if (sl.met[foeId]) { this.table(foeId); return; }
sl.met[foeId] = 1; G.saveProgress(p); this.seen = foeId;
this.intro(foeById(foeId), () => this.table(foeId));
}
table(foeId, car = null) {
const ui = this.ui, g = this.g, p = g.progress, o = S.offer(p, foeId, car), F = o.foe, lock = G.courseLock(p, COURSES.find((c) => c.id === F.course)), ok = o.ok && !lock; this.stake = o.car;
const again = car && ui.name === 'stake' && this.stripX !== undefined;
ui.clear(); ui.name = 'stake'; ui.el.classList.add('dim'); ui.worldBack(F.region); this.foe = foeId; SlipsUI.warm(g, F);
if (!ok) emit('slips', { p, foe: foeId, how: 'refused', car: o.car, value: o.value });
const strip = p.garage.length < 2 ? '' : `<div class="ststrip">${S.byValue(p).map((id) => { const v = G.carValue(p, id), fit = v >= o.floor; return `<button class="stcar ${id === o.car ? 'cur' : ''} ${fit ? 'fit' : 'short'}" ${fit ? `data-act="stakecar" data-car="${id}" data-foe="${foeId}"` : 'disabled'} aria-label="${esc(carById(id).name)}">${ART.carSide(BODIES[bodyOf(id)], G.looksOf(p, id).paint, 'carside', 'st' + id)}<b class="num">${fit ? TICK(12) : EM.lock(11)}${fmt(v)}</b></button>`; }).join('')}</div>`;
const owed = o.owed.length ? `<div class="stowed">${EM.lock(18)}${FOES.filter((f) => !f.boss).map((f) => `<i class="${S.beaten(p, f.id) ? 'got' : ''}">${rivalTag(f.id, 44)}</i>`).join('')}<b class="num">${FOES.length - 1 - o.owed.length}/${FOES.length - 1}</b></div>` : '';
const none = !S.fitFor(p, F).length;
const way = none ? `<div class="stway"><span class="stgap">${EM.lock(16)}<b class="num">−${fmt(o.short)}</b></span><button class="btn cyan" data-act="garage">${UP(18)}<span>Garage</span></button><button class="btn cyan" data-act="shop">${CARIC(22)}<span>Car shop</span></button></div>` : '';
const btn = ok ? `<button class="btn primary hold" data-hold="race" aria-label="${HWORD(g, 'Hold to race for slips', 'Race for slips')}">${HBAR()}<span>${HWORD(g, 'Hold to race', 'Race for slips')}</span><small>Lose it and it's gone</small></button>`
: lock ? `<button class="btn primary" disabled>${starLock(lock)}</button>` : `<button class="btn primary" disabled>${EM.lock(14)} ${o.short ? `<span class="num">${fmt(o.floor)}</span>` : 'Race'}</button>`;
ui.el.innerHTML = `<div class="stake panel fp" style="--c1:${F.c1};--c2:${F.c2}"><div class="phead2">${portraitHtml(F, 'fport')}<div>${foeName(F, 'stwho')}<p class="stline">${esc(F.line)}</p></div>${SLIP(34, 'stslip')}</div>
      <div class="pbody">${needHtml(o.value, o.floor)}${owed}${way}${strip}<div class="sttable">
        ${carCard(p, o.car, true, o.value, 'mine', `${SLIP(15)}<span>AT STAKE</span>`)}
        <div class="stvs">${ART.title('VS', 'stvst', 'gold2')}</div>
        ${carCard(p, o.prize, false, o.prizeValue, 'theirs', `${SLIP(15)}<span>${esc(F.who)}</span>`)}</div></div>
      <div class="pfoot">${btn}${way ? '' : '<button class="btn" data-act="garage">Garage</button>'}<button class="btn" data-act="back" data-to="courses" data-back>Back</button></div></div>`;
this.bindHold('race', () => this.put(foeId));
if (sweep('stakeview')) this.showStake(again ? this.stripX : null);
}
showStake(from = null) {
const L = this.ui.el.querySelector('.ststrip'), cur = L && L.querySelector('.cur'); if (!L) return;
const W = document.createElement('div'), soft = still() ? 'auto' : 'smooth', most = () => L.scrollWidth - L.clientWidth; W.className = 'stwrap'; L.replaceWith(W); W.append(L);
for (const d of [-1, 1]) { const b = document.createElement('i'); b.className = 'stgo ' + (d < 0 ? 'l' : 'r'); b.setAttribute('aria-hidden', 'true'); b.innerHTML = '<svg viewBox="0 0 20 28"><path d="M5 4l10 10L5 24"/></svg>'; W.append(b);
b.addEventListener('click', () => { this.g.sound.ui('click'); L.scrollBy({ left: d * L.clientWidth * 0.7, behavior: soft }); }); }
if (from !== null) L.scrollLeft = from;
if (cur) { const a = L.getBoundingClientRect(), b = cur.getBoundingClientRect(); L.scrollTo({ left: L.scrollLeft + (b.left + b.right - a.left - a.right) / 2, behavior: from === null ? 'auto' : soft }); }
const ends = () => { const x = L.scrollLeft; this.stripX = x; L.classList.toggle('more-l', x > 4); L.classList.toggle('more-r', x < most() - 4); };
L.addEventListener('scroll', ends, { passive: true }); ends();
L.addEventListener('wheel', (e) => { const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode ? 24 : 1); if (d < 0 ? L.scrollLeft < 1 : L.scrollLeft > most() - 1) return; e.preventDefault(); L.scrollLeft += d; }, { passive: false });
}
bindHold(name, done, ms = HOLD_MS) {
const b = this.ui.el.querySelector(`[data-hold="${name}"]`); if (!b) return;
let t0 = 0, raf = 0, fired = false;
const bar = b.querySelector('i');
const stop = () => { if (fired) return; t0 = 0; cancelAnimationFrame(raf); bar.style.width = '0%'; b.classList.remove('holding'); };
const tick = (now) => {
if (!t0 || !b.isConnected) return;
const k = Math.min(1, (now - t0) / ms); bar.style.width = (k * 100).toFixed(1) + '%';
if (k >= 1) { fired = true; b.classList.add('done'); this.g.sound.ui('bank'); done(); return; }
raf = requestAnimationFrame(tick);
};
const word = b.querySelector('span'), was = word.textContent, said = b.getAttribute('aria-label'); let armed = 0, late = 0, wait = 0, down = false;
const calm = () => { if (!armed || fired) return; armed = 0; clearTimeout(late); removeEventListener('pointerdown', away, true); word.textContent = was; if (said) b.setAttribute('aria-label', said); b.classList.remove('armed'); b.style.minWidth = ''; };
const away = (e) => { if (!b.isConnected || !b.contains(e.target)) calm(); };
const tapped = () => {
clearTimeout(wait); wait = 0; if (fired || !b.isConnected || (this.ui.deaf && this.ui.deaf())) return;
if (!armed) { armed = performance.now(); b.style.minWidth = b.offsetWidth + 'px'; word.textContent = 'Confirm'; b.setAttribute('aria-label', 'Confirm: ' + (said || was)); b.classList.add('armed'); this.g.sound.ui('click'); addEventListener('pointerdown', away, true); late = setTimeout(calm, 5000); return; }
if (performance.now() - armed < 600) return;
fired = true; clearTimeout(late); removeEventListener('pointerdown', away, true); b.classList.add('done'); this.g.sound.ui('bank'); done(true);
};
b.addEventListener('pointerup', (e) => { if (!down) return; down = false; const r = b.getBoundingClientRect(); if (e.clientX < r.left - 12 || e.clientX > r.right + 12 || e.clientY < r.top - 12 || e.clientY > r.bottom + 12) return; clearTimeout(wait); wait = setTimeout(tapped, 150); });
b.addEventListener('pointercancel', () => { down = false; });
b.addEventListener('click', () => { if (wait) tapped(); });
const start = () => { if (t0 || fired) return; t0 = performance.now(); b.classList.add('holding'); this.g.sound.ui('click'); raf = requestAnimationFrame(tick); };
b.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' || e.pointerType === 'pen') { down = true; return; } e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (er) { } start(); });
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, stop);
b.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); start(); } });
b.addEventListener('keyup', stop); b.addEventListener('blur', stop);
}
put(foeId) {
const g = this.g, p = g.progress, o = S.offer(p, foeId, this.stake), F = o.foe; if (!o.ok) return;
const first = !S.slipsOf(p).staked[foeId] && this.seen !== foeId;
const go = () => {
this.seen = null; this.armed = foeId; this.stake = o.car;
const race = () => this.ui.launch('duel', 'duel');
if (p.car === o.car && g.carMesh.bodyId === bodyOf(o.car)) { race(); return; }
p.car = o.car; G.saveProgress(p); g.refreshCar(); race();
};
if (first) this.intro(F, go); else go();
}
lights(foeId) {
const p = this.g.progress, armed = this.armed; this.armed = null;
if (armed !== foeId) return null;
if (!S.begin(p, foeId, this.stake)) return null;
G.saveProgress(p);
emit('slips', { p, foe: foeId, how: 'stake', car: S.pendingOf(p).car, value: S.pendingOf(p).value });
return foeId;
}
lose(why, then) {
const g = this.g, p = g.progress, r = S.settleLoss(p, why); if (!r) { then(); return; }
G.saveProgress(p); g.refreshCar();
emit('slips', { p, foe: r.foe.id, how: why === 'race' ? 'lost' : 'forfeit', car: r.car, value: r.value }); emit('car', { p, how: 'lost', id: r.car });
this.ui.clear(); this.ui.name = 'slips-out';
this.outro('lost', r, then);
}
show(html, cls, ms, then, style = '') {
this.hide();
const host = document.getElementById('screen'); host.insertAdjacentHTML('beforeend', `<div class="foemoment ${cls} ${still() ? 'still' : ''}" style="${style}" role="dialog">${html}</div>`);
const el = (this.el = host.lastElementChild); let over = false;
const end = () => { if (over) return; over = true; clearTimeout(t); removeEventListener('keydown', key, true); el.classList.add('out'); setTimeout(() => el.remove(), still() ? 0 : 180); if (this.el === el) this.el = null; then(); };
const t = setTimeout(end, ms), born = performance.now(), deaf = sweep('thumbguard') && /^foutro/.test(cls) ? 900 : 250;
const key = (e) => { if (['Enter', ' ', 'Escape'].includes(e.key) && performance.now() - born > deaf) { e.stopPropagation(); e.preventDefault(); end(); } };
el.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (performance.now() - born > deaf) end(); });
el.addEventListener('click', (e) => e.stopPropagation()); el.addEventListener('pointerup', (e) => e.stopPropagation());
addEventListener('keydown', key, true);
this.end = end; this.deafTo = deaf > 250 ? born + deaf : 0; return el;
}
hide() { this.wait = null; if (this.el) { this.el.remove(); this.el = null; } }
typed(fn) { if (FT) { fn(FT); return; } const w = (this.wait = {}); lettering().then((m) => { if (this.wait !== w) return; this.wait = null; fn(m); }); }
up() { return !!this.el; }
sounds(list) { for (const [ms, name] of list) setTimeout(() => { if (this.el) this.g.sound.ui(name); }, still() ? 0 : ms); }
streaks(F, n = 16) { let s = ''; for (let k = 0; k < n; k++) { const y = (k * 61.8) % 100, w = 18 + (k * 37) % 46, d = (k * 53) % 260; s += `<i style="top:${y.toFixed(1)}%;width:${w}%;height:${2 + (k * 7) % 12}px;background:${k % 3 ? F.c1 : k % 2 ? F.c2 : '#fff'};animation-delay:${d}ms"></i>`; } return `<div class="fstreaks">${s}</div>`; }
intro(F, then) {
const C = F.car, car = ART.carSide(BODIES[C.body], C.look.paint, 'carside', 'in' + F.id), badge = CB.badge(carById(C.id).type, 14);
const snd = this.g.sound, t0 = performance.now(), sp = snd.prepareSting ? snd.prepareSting(F.id) : Promise.resolve(false);
let got = null; sp.then((ok) => { got = !!ok; });
this.typed((T) => {
const go = () => {
const words = T ? T.intro(F, { car, carName: C.name, badge }) : `<div class="fwords"><div class="fname">${F.who.split(' ').map((w) => ART.title(w, 'fnm', 'gold')).join('')}</div><p class="fline">${esc(F.line)}</p><div class="fcar">${car}<div>${ART.title(C.name, 'fcn')}${badge}</div></div></div>`;
const ms = still() ? 2200 : 2800, born = performance.now(), done = () => { if (performance.now() - born < ms - 60 && snd.stopSting) snd.stopSting(0.3); then(); };
this.show(`${this.streaks(F)}<div class="ffig">${heroHtml(F, 'fhero')}</div>${words}${rivalTag(F.id, 64, 'fcrew')}<div class="fwhite"></div>`, 'fintro' + (F.boss ? ' boss' : ''), ms, done, `--c1:${F.c1};--c2:${F.c2}`);
this.stung = !!(got && snd.sting && snd.sting(F.id));
if (!this.stung) this.sounds([[0, 'zone'], [330, 'link'], [820, F.boss ? 'degenerate' : 'bank'], [1500, 'sweet']]);
};
const left = 600 - (performance.now() - t0);
if (got !== null || left <= 0) { go(); return; }
const w = (this.wait = {}); Promise.race([sp, new Promise((r) => setTimeout(r, left))]).then(() => { if (this.wait !== w) return; this.wait = null; go(); });
});
}
static warm(g, F) {
const p = g.progress, sl = S.slipsOf(p);
if (!F || !g.sound || !g.sound.prepareSting || S.beaten(p, F.id) || (sl.met[F.id] && sl.staked[F.id])) return;
if (G.courseLock(p, COURSES.find((c) => c.id === F.course))) return;
g.sound.prepareSting(F.id);
}
outro(how, r, then) {
const F = r.foe, won = how === 'won', id = won ? r.car : r.car, c = carById(id), lk = won ? c.look : r.look;
this.typed((T) => {
const line = won ? F.out.lost : F.out.won, words = T ? T.outro(won, F, line) : `<div class="fwords"><div class="fname small">${ART.title(won ? 'SLIP TAKEN' : 'SLIP LOST', 'fnm', won ? 'gold' : 'grey')}</div><p class="fline">${esc(line)}</p></div>`;
this.show(`${this.streaks(F, 9)}<div class="ffig">${heroHtml(F, 'fhero')}</div>${words}
        <div class="froad"><div class="fcarrun">${ART.carSide(BODIES[bodyOf(id)], lk.paint, 'carside', 'out' + id)}</div><div class="fslip">${SLIP(58)}</div></div>
        <div class="fcarname">${T ? T.tag(c.name, F) : ART.title(c.name, 'fcn', won ? 'gold2' : 'grey')}<span class="num">${won ? '+' : '−'}${fmt(won ? S.prizeValue(F) : r.value)}</span></div>`,
'foutro ' + how, still() ? 2600 : 3400, then, `--c1:${F.c1};--c2:${F.c2}`);
this.sounds(won ? [[0, 'link'], [700, 'bank'], [1300, 'levelup']] : [[0, 'wipe'], [900, 'wipe']]);
});
}
ending(then) {
const p = this.g.progress, ch = p.champ || {}, h = Math.floor((ch.seconds || 0) / 3600), m = Math.round(((ch.seconds || 0) % 3600) / 60);
const row = (a, b) => `<span><i>${a}</i><b class="num">${b}</b></span>`;
this.show(`<div class="endroll"><div class="endbadge">${stampImg('champion', 'endstamp')}</div>${ART.title('GRIP IS FOR QUITTERS', 'endt', 'gold')}
      <div class="endnums">${row('LEVEL', ch.level)}${row('RACES', fmt(ch.runs || 0))}${row('ON THE ROAD', h ? `${h} H ${m}` : `${m} MIN`)}${row('STARS', `${G.starsOf(p)}/${STAR_MAX}`)}${row('SLIPS', `${count(p, 'slipsWon')}-${count(p, 'slipsLost')}`)}</div>
      <div class="endnames"><p><i>AN IDEA BY</i> EVRTEK</p><p><i>BUILT BY</i> FUNDI</p><p><i>DRAWN BY</i> KALAKAR &amp; PORTERO</p><p><i>RUN BY</i> DIRIGENT</p><p><i>SOUND</i> ELEVENLABS</p><p class="endst">REIMERTEK STUDIOS</p></div>
      <p class="endnow">The road is yours. Keep driving.</p></div>`, 'fend', still() ? 9000 : 10500, then);
this.sounds([[0, 'degenerate'], [1400, 'star'], [2600, 'levelup']]);
}
static who(F, cls) { return foeName(F, cls); }
static crown(px = 22) { return `<svg class="crown" viewBox="0 0 24 24" width="${px}" height="${px}" role="img" aria-label="Game won"><path d="M3 18L2 6l6 5 4-8 4 8 6-5-1 12z" fill="url(#gGold)" stroke="#2a0a20" stroke-width="1.2" stroke-linejoin="round"/><path d="M3 20h18v2.4H3z" fill="url(#gGold)"/></svg>`; }
}
void rank; void tally;

