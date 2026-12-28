
import { VERSION } from './config.js?v=1.5.2-t1';
import * as G from './garage.js?v=1.5.2-t1';
import * as EM from './emblems.js?v=1.5.2-t1';
import * as ART from './art.js?v=1.5.2-t1';
import { rank, tierOf, toneOf } from './ranks.js?v=1.5.2-t1';
import { REGIONS } from './courses/index.js?v=1.5.2-t1';
import { carById, bodyOf } from './data/cars.js?v=1.5.2-t1';
import * as CB from './classbadges.js?v=1.5.2-t1';
import { sweep } from './sweep.js?v=1.5.2-t1';
const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
export const stamped = (p) => `${p}?v=${VERSION}`;
const pct = (f) => (Math.max(0, Math.min(1, f)) * 100).toFixed(1) + '%';
const fmt = (n) => Math.round(n).toLocaleString('en-US');
export const crest = (region, px = 28, cls = '') => `<img class="crest ${cls}" src="${stamped(`art/regions/crest-${region}.svg`)}" width="${px}" height="${px}" alt="" draggable="false">`;
export const carBadge = (id, locked = false, cls = '') => `<img class="carbadge ${cls}" src="${stamped(`art/cars/car-${bodyOf(id)}${locked ? '-locked' : ''}.svg`)}" width="240" height="132" alt="" draggable="false">`;
export const rivalTag = (who, px = 28, cls = '') => `<img class="rtag-art ${cls}" src="${stamped(`art/rivals/tag-${who.toLowerCase().replace(/ /g, '-')}.svg`)}" width="${px}" height="${px}" alt="" draggable="false">`;
export const stampImg = (name, cls = '') => `<img class="stamp ${cls}" src="${stamped(`art/stamps/stamp-${name}.svg`)}" alt="" draggable="false">`;
const inBar = (I) => (I.max ? '<b class="num">MAX</b>' : `<b class="num"><em>XP</em>${fmt(I.into)}<u>/ ${fmt(I.need)}</u></b>`);
const nextUp = (I, hex) => (I.max ? '' : `<span class="lvnext${I.level >= 39 ? ' wing' : ''}" aria-hidden="true">${rank(I.level + 1, hex)}</span>`);
const said = (I) => (I.max ? `Level ${I.level}` : `Level ${I.level}, ${fmt(I.need - I.into)} XP to level ${I.level + 1}`);
export function levelRow(p, { hex = 30, share = true, extra = '' } = {}) {
const I = G.levelInfo(p.xp); if (I.level >= 70 && sweep('headfit')) hex = Math.round(hex * (I.level < 90 ? 0.9 : 0.77));
return `<div class="lvrow">${rank(I.level, hex)}<div class="lvbar" role="img" aria-label="${said(I)}"><i style="width:${pct(I.frac)}"></i>${inBar(I)}</div>${nextUp(I, Math.round(hex * 0.72))}${share ? `<button class="icon-btn lvshare" data-act="share" aria-label="Brag">${EM.share(22)}</button>` : ''}${extra}</div>`;
}
export function verdictHtml(p, c, cls = '') {
const v = G.verdict(G.rating(p), c.difficulty), f = G.fit(G.levelOf(p), c), n = Math.round(Math.abs(f.mult - 1) * 100);
const xp = f.kind === 'in' || !n ? '' : `<small class="vxp ${f.kind}">XP ${f.kind === 'under' ? '+' : '−'}${n}%</small>`;
return `<span class="verdict ${v.cls} ${cls}">${v.word}${xp}</span>`;
}
export function starLock(lock, cls = '') {
return `<span class="lockb ${cls}">${EM.lock(16)}${ART.title(String(lock.stars), 'lkt', 'lilac')}${EM.star(14)}<span class="lkbar"><i style="width:${pct(lock.have / lock.stars)}"></i></span><small class="num">${lock.have}/${lock.stars}</small></span>`;
}
export const levelLock = (n, cls = '') => `<span class="lockl ${cls}">${EM.lock(14)}${ART.title('LV ' + n, 'lkt', 'lilac')}</span>`;
const CHIP = {
stars: (s) => [EM.star(22), `×${s.mult.toFixed(1)}`, s.mult >= 1 ? 'gold2' : 'grey', s.stars + ' ★'],
deg: (s) => [EM.degenerate(22), `×${s.mult.toFixed(1)}`, 'hot', 'DEGENERATE'],
under: (s) => [EM.under(22), `+${Math.round((s.mult - 1) * 100)}% XP`, 'gold2', 'UNDER-LEVEL'],
over: (s) => [EM.over(22), `-${Math.round((1 - s.mult) * 100)}% XP`, 'grey', 'OVER-LEVEL'],
first: (s) => [EM.firstClear(22), `+${fmt(s.add)}`, 'cyan', s.finish ? 'FIRST FINISH' : 'FIRST CLEAR'],
newstar: (s) => [EM.star(22), `+${fmt(s.add)}`, 'gold2', s.n > 1 ? s.n + ' NEW ★' : 'NEW ★'],
firstdeg: (s) => [EM.degenerate(22), `+${fmt(s.add)}`, 'hot', 'FIRST DEGENERATE'],
duelwon: (s) => [EM.xp(22), `×${s.mult.toFixed(1)}`, 'pink', 'DUEL WON'],
duellost: (s) => [EM.xp(22), `×${s.mult.toFixed(2).replace(/0$/, '')}`, 'grey', 'DUEL'],
firstwin: (s) => [EM.firstClear(22), `+${fmt(s.add)}`, 'cyan', 'FIRST WIN'],
};
const chipHtml = (s) => { const c = (CHIP[s.k] || (() => [EM.xp(22), '+' + fmt(s.add || 0), 'cyan', '']))(s); return `<span class="chip ${c[2]}">${c[0]}${ART.title(c[1], 'ct', c[2])}${c[3] ? `<small>${c[3]}</small>` : ''}</span>`; };
const chipsOf = (X) => (sweep('xpclimb') ? X.steps.filter((s) => !(s.k === 'stars' && s.mult < 1)) : X.steps);
const badge = (L) => {
if (!sweep('headfit') || L < 40) return `<span class="xprank">${rank(L, 34)}</span>`;
const low = document.documentElement.classList.contains('short'), hex = low && L >= 90 ? 28 : 34, u = hex / 75, up = L < 70 ? 0 : (L < 90 ? 31 : 45) * u - (low ? 5 : 2), side = (38 + Math.min(6, Math.floor(L / 10) - 4) * 4) * u - (low ? 9 : 5);
return `<span class="xprank" style="margin:${Math.max(0, Math.round(up))}px ${Math.max(0, Math.round(side))}px ${L < 90 ? 0 : Math.max(0, Math.round(up))}px">${rank(L, hex)}</span>`;
};
const toGo = (I) => (I.max ? '' : `<small class="togo"><b class="num">${fmt(I.need - I.into)}</b> to LV ${I.level + 1}</small>`);
export function xpBlock(X) {
const I = G.levelInfo(X.from);
return `<div class="xpbox"><div class="xprow">${badge(I.level)}
    <div class="xpmid"><div class="xpline"><div class="xpbar"><i class="now" style="width:${pct(I.frac)}"></i><i class="had" style="width:${pct(I.frac)}"></i>${inBar(I)}</div>${nextUp(I, 24)}</div><div class="xpchips">${sweep('steady') ? chipsOf(X).map(chipHtml).join('').replace(/class="chip/g, 'class="wait chip') : ''}</div></div>
    <span class="xpgot"><span class="xpgain">${EM.xp(26)}<span class="xpn">${ART.title('+0', 'xpnum', 'cyan')}</span></span>${toGo(I)}</span>
    <button class="icon-btn lvshare" data-act="share" aria-label="Brag">${EM.share(22)}</button></div></div>`;
}
export function reveal(ui, root, X, delay = 0) {
const box = root.querySelector('.xpbox'); if (!box) return;
const bar = box.querySelector('.xpbar .now'), had = box.querySelector('.xpbar .had'), num = box.querySelector('.xpn'), chips = box.querySelector('.xpchips'); let bdg = box.querySelector('.xprank');
let L = G.levelInfo(X.from).level, upFired = false, ended = false;
const climb = sweep('xpclimb'), kept = chipsOf(X), wait = [...chips.children], seen = new Set();
const chipIn = (s) => { let c = wait[kept.indexOf(s)]; seen.add(s); if (c) c.classList.remove('wait'); else { chips.insertAdjacentHTML('beforeend', chipHtml(s)); c = chips.lastElementChild; } return c; };
const show = (gain) => {
const I = G.levelInfo(X.from + gain);
bar.style.width = pct(I.frac); if (I.level !== L) had.style.width = '0%'; for (const [q, h] of [['.xpbar > b', inBar(I)], ['.togo', toGo(I)]]) { const e = box.querySelector(q); if (e) e.outerHTML = h; } num.innerHTML = ART.title('+' + fmt(gain), 'xpnum', 'cyan');
if (I.level !== L) {
L = I.level; { const n = box.querySelector('.lvnext'); if (n) n.outerHTML = nextUp(I, 24); } bdg.insertAdjacentHTML('afterend', badge(L)); bdg.remove(); bdg = box.querySelector('.xprank'); box.classList.remove('roll'); void box.offsetWidth; box.classList.add('roll');
if (climb) { if (!upFired && X.L1 > X.L0 && L >= X.L1) { upFired = true; ui.levelUp(X, X.L1); } }
else if (!upFired) { upFired = true; ui.levelUp(X, L); } else ui.levelUpMore(L);
}
};
let segs = [{ to: X.base, ms: 650 }].concat(X.steps.map((s) => ({ to: s.total, ms: 450, step: s })));
if (climb) { const m = X.steps.filter((s) => s.mult != null), k = m.filter((s) => kept.includes(s)); segs = [{ to: m.length ? m[m.length - 1].total : X.base, ms: 650 + 200 * k.length, steps: k }].concat(X.steps.filter((s) => s.mult == null).map((s) => ({ to: s.total, ms: 450, step: s }))); }
box.toEnd = () => { if (ended) return; ended = true; for (const s of kept) if (!seen.has(s)) chipIn(s); show(X.total); };
if (still()) { box.toEnd(); return; }
let i = 0, from = 0, t0 = 0;
const run = (now) => {
if (!box.isConnected || ended) return;
const sg = segs[i]; if (sg.steps && t0) sg.steps.forEach((s, j) => { if (!seen.has(s) && now - t0 > 180 + 200 * j) { chipIn(s).classList.add('pop'); ui.g.sound.ui('tally', s.mult < 1 ? -1 : j); } });
if (!t0) { t0 = now; if (sg.step) { const c = chipIn(sg.step); c.classList.add('pop'); ui.g.sound.ui('tally', sg.step.mult != null && sg.step.mult < 1 ? -1 : i); } }
const k = Math.min(1, (now - t0) / sg.ms), e = 1 - Math.pow(1 - k, 3);
show(Math.round(from + (sg.to - from) * e));
if (k < 1) { requestAnimationFrame(run); return; }
from = sg.to; i++; t0 = 0; if (i === segs.length) ended = true;
if (i < segs.length) { const id = setTimeout(() => requestAnimationFrame(run), 120); (ui.resTs ||= []).push(id); }
};
const id = setTimeout(() => requestAnimationFrame(run), delay); (ui.resTs ||= []).push(id);
}
export class Moments {
constructor(ui) {
this.ui = ui; this.q = []; this.cur = null;
document.addEventListener('pointerdown', (e) => { if (this.cur && !(this.ui.deaf && this.ui.deaf()) && !(e.target.closest && e.target.closest('.moment [data-act]'))) this.next(); }, true);
}
clear() { this.q = []; if (this.cur) { clearTimeout(this.cur.t); this.cur.el.remove(); this.cur = null; } }
add(m) { this.q.push(m); if (!this.cur) this.next(); }
up() { return !!this.cur; }
next() {
if (this.cur) { clearTimeout(this.cur.t); const el = this.cur.el; el.classList.add('out'); setTimeout(() => el.remove(), 260); this.cur = null; }
const m = this.q.shift(); if (!m) return;
const host = this.ui.el; if (!host || !host.isConnected) return;
host.insertAdjacentHTML('beforeend', `<div class="moment ${m.cls}" role="status">${m.html}</div>`);
const el = host.lastElementChild; this.cur = { el, m, t: setTimeout(() => this.next(), m.ms) };
if (m.sound) this.ui.g.sound.ui(m.sound);
if (m.on) m.on(el);
}
}
export const lvHex = () => (document.documentElement.classList.contains('short') ? 58 : 92);
export function levelUpHtml(p, X) {
const L1 = X.L1, newTier = tierOf(L1).n !== tierOf(X.L0).n;
const items = X.opened.filter((o) => o.kind === 'car' || o.kind === 'part').slice(0, 4).map((o) => o.kind === 'car'
? `<button class="lvitem car" data-act="unlock" data-kind="car" data-id="${o.id}" aria-label="${o.name}">${carBadge(o.id)}<span class="lvtag">${EM.newCar(20)}${ART.title(o.name, 'lvin', 'pink')}${CB.chip(carById(o.id).type, 20)}</span></button>`
: `<button class="lvitem part" data-act="unlock" data-kind="part" data-id="${o.id}" aria-label="${o.name}">${ART.partArt(o.art)}<span class="lvtag">${EM.newPart(20)}${ART.title(o.name, 'lvin', 'gold2')}</span></button>`).join('');
const nx = items ? null : G.nextUnlock(p, L1);
const next = nx ? `<span class="lvitem next">${nx.kind === 'car' ? carBadge(nx.id, true) : ART.partArt(nx.art)}<span class="lvtag">${levelLock(nx.level)}${ART.title(nx.name, 'lvin', 'lilac')}${nx.kind === 'car' ? CB.chip(carById(nx.id).type, 20, 'dim') : ''}</span></span>` : '';
const sun = L1 >= 90 && sweep('headfit') ? ` style="--sun:${Math.round(45.5 * lvHex() / 75)}px"` : '';
return `<div class="lvcore"${sun}><div class="lvburst">${EM.burst(220)}</div><div class="lvbadge">${rank(L1, lvHex())}</div></div>
    <div class="lvtitle">${ART.title('LEVEL ' + L1, 'lvt', 'gold2')}</div>${newTier ? `<div class="lvtier">${ART.title(tierOf(L1).name, 'lvtn', toneOf(tierOf(L1).n))}</div>` : ''}
    <div class="lvopen">${items || next}</div>
    <button class="btn cyan lvbrag" data-act="share">${EM.share(18)}<span>Brag</span></button>`;
}
export const regionName = (id) => (REGIONS.find((r) => r.id === id) || { name: id }).name;
export function stampsHtml(list) { return `<div class="stamps">${list.map((n, i) => stampImg(n, 's' + i + ' ' + n)).join('')}</div>`; }
export function slamStamps(ui, root, at) {
const els = [...root.querySelectorAll('.stamps .stamp')];
els.forEach((el, i) => { const id = setTimeout(() => { if (!root.isConnected) return; el.classList.add('slam'); if (!still()) { const p = root.querySelector('.results'); if (p) { p.classList.remove('shake'); void p.offsetWidth; p.classList.add('shake'); } } ui.g.sound.ui('stamp'); }, still() ? 0 : at + i * 380); (ui.resTs ||= []).push(id); });
}
export { rank, tierOf };

