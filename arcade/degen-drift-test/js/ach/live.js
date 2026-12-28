
import { VERSION } from '../config.js?v=1.5.2-t1';
import * as G from '../garage.js?v=1.5.2-t1';
import { activeSlot } from '../slots.js?v=1.5.2-t1';
import { on, emit, tally, most, count } from '../career.js?v=1.5.2-t1';
import { record } from '../duel/duelui.js?v=1.5.2-t1';
import { LIST } from './list.js?v=1.5.2-t1';
import * as E from './engine.js?v=1.5.2-t1';
import { sweep } from '../sweep.js?v=1.5.2-t1';
const POP_MS = 3000;
const LIVE = {}; for (const a of LIST) { const m = /^t:(maxMult|bestChain|chainLinks|bestRow)$/.exec(a.how); if (m) (LIVE[m[1]] ||= []).push(a); }
export const TROPHY = '<svg class="ico trophy" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v6.5a5 5 0 0 1-10 0z" fill="url(#gGold)" stroke="#2a0a20" stroke-width="1"/><path d="M7 5H3.5v2A4 4 0 0 0 7.4 11M17 5h3.5v2a4 4 0 0 1-3.9 4" fill="none" stroke="#ffd36a" stroke-width="1.8"/><path d="M12 14.5v3.2M8 20.5h8l-1-2.8H9z" fill="#ffd36a" stroke="#ffd36a" stroke-width="1.4" stroke-linejoin="round"/></svg>';
let kit = null, style = null;
const css = () => (style ||= new Promise((ok) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `css/ach.css?v=${VERSION}`; l.onload = () => ok(true); l.onerror = () => { style = null; l.remove(); ok(false); }; document.head.appendChild(l); }));
export function load() { return (kit ||= Promise.all([import('./icons.js?v=1.5.2-t1'), import('./screen.js?v=1.5.2-t1'), css()]).then(([icons, screen]) => ({ icons, screen })).catch((e) => { console.warn('achievements', e && e.message); kit = null; return null; })); }
function popEl(k, a, at, all, place = '') { const el = document.createElement('div'); el.className = `achpop t${a.tier} at-${at}${place}`; el.setAttribute('role', 'status'); el.innerHTML = k.screen.popHtml(a, k.icons, at, all); return el; }
export async function samples() { const k = await load(), L = Object.values(LIVE).flat(); return k ? [...L.map((a) => [a]), L].map((all) => { const el = popEl(k, all[0], 'run', all); el.removeAttribute('role'); return el; }) : []; }
export class Achievements {
constructor(game) {
this.g = game; this.q = []; this.now = []; this.rowed = []; this.sum = null; this.full = false; this.pop = null; this.t = 0; this.Sc = null;
on('*', (d, type) => this.event(type, d));
}
get p() { return this.g.progress; }
ready() { return !!activeSlot() && !!this.p && !!this.p.picked; }
event(type, d) {
if (type === 'slot') { this.load(); return; }
if (!this.ready() || (d.p && d.p !== this.p)) return;
if (type === 'camera') { if (d.best) tally(this.p, 'camBeats'); if (d.slide) tally(this.p, 'camSlides'); }
if (type !== 'ach') this.check();
}
live(e, s) {
if (!this.ready() || (this.g.duel && this.g.duel.active)) return;
const p = this.p; let hit = false;
for (const [k, v] of [['maxMult', e.mult], ['bestChain', e.type === 'bank' ? e.value : 0], ['chainLinks', s.chainLinks], ['bestRow', s.bestRow]]) {
if (!(v > count(p, k))) continue;
for (const a of LIVE[k]) if (v >= a.n && !(p.ach && p.ach.got && p.ach.got[a.id])) hit = true;
if (hit) most(p, k, v);
}
if (hit) this.check();
}
check() {
const p = this.p, list = E.check(p, { duels: record() });
if (!list.length) return list;
this.keep();
this.now.push(...list); this.q.push(...list);
if (p.ach.full && !p.ach.shown) this.full = true;
emit('ach', { p, list: list.map((a) => a.id) });
this.pump();
return list;
}
keep() { if (!this.g.stale) G.saveProgress(this.p); }
load() {
this.q = []; this.now = []; this.sum = null; this.full = false; this.drop();
if (!this.ready()) return;
const p = this.p, list = E.check(p, { duels: record(), old: true });
if (list.length) { this.keep(); this.sum = list; }
this.full = !!(p.ach.full && !p.ach.shown);
this.pump();
}
runStarts() { const D = this.g.duel; if (!(D && D.active && D.legNo > 1)) this.now = this.rowed = []; }
place() {
const g = this.g, ui = g.ui, duel = g.duel && g.duel.active;
if (!this.ready() || g.loading || document.hidden) return null;
if (g.state === 'run') return duel ? null : 'run';
if (g.state === 'countdown' || g.state === 'paused') return null;
if (!ui.name || ['start', 'slots', 'name', 'pick', 'stake', 'stake-left', 'slips-out'].includes(ui.name) || ui.slips.up() || ui.moments.up() || document.querySelector('.achfull')) return null;
if (ui.name === 'settings' && sweep('popsaway') && document.documentElement.classList.contains('short')) return null;
return 'menu';
}
fitting() { const S = this.g.gfx && this.g.gfx.show; return !!S && this.g.state === 'garage' && S.running(); }
pump() {
clearTimeout(this.t); if (this.pop || this.busy || !(this.sum || this.q.length || this.full)) return;
const at = this.fitting() ? null : this.place(), ui = this.g.ui;
if (at && this.sum && ui.name === 'title') { this.summary(); return; }
if (at === 'menu' && /^(results|duel-result)$/.test(ui.name)) this.q = this.q.filter((a) => !this.rowed.includes(a));
if (at && this.q.length) { this.show(this.q.shift(), at); return; }
if (at === 'menu' && this.full && !this.sum && !this.q.length && !/^(stake|duel-leg)/.test(ui.name) && performance.now() - ui.shownAt > 1200 && !this.counting()) { this.hundred(); return; }
this.t = setTimeout(() => this.pump(), 350);
}
counting() { const ui = this.g.ui; return /^(results|duel-result)$/.test(ui.name) && performance.now() - ui.shownAt < 6000; }
async show(a, at) {
this.busy = true; const k = await load(); this.busy = false;
if (!k) { this.q = []; return; }
if (this.place() !== at || this.fitting()) { this.q.unshift(a); this.pump(); return; }
const all = [a]; let place = '';
if (at === 'menu' && sweep('popsaway')) { if (this.q.length > 1) { all.push(...this.q.splice(0)); a = all[all.length - 1]; } place = ' ' + this.side(); }
const el = popEl(k, a, at, all, place);
document.body.appendChild(el); this.pop = el;
this.g.sound.ui(at === 'run' ? 'sweet' : a.tier === 4 ? 'degenerate' : 'star');
const id = setTimeout(() => this.drop(true), POP_MS); el._t = id;
if (at === 'run') { el._w = setInterval(() => { if (this.place() !== 'run') this.drop(true); }, 120); }
if (place) { const o = (el._o = new MutationObserver(() => { if (this.place() !== 'menu') { this.drop(true); return; } const s = this.side(); if (!el.classList.contains(s)) { el.classList.remove('by-car', 'by-foot'); el.classList.add(s); } })); o.observe(this.g.ui.el, { childList: true }); }
}
side() { return ['garage', 'shop', 'tuning', 'title', sweep('coursecard') && 'course'].includes(this.g.ui.name) ? 'by-car' : 'by-foot'; }
drop(next = false) {
const el = this.pop; this.pop = null;
if (el) { clearTimeout(el._t); clearInterval(el._w); if (el._o) el._o.disconnect(); el.classList.add('out'); setTimeout(() => el.remove(), 240); }
if (next) setTimeout(() => this.pump(), 260);
}
rowHtml() { return this.now.length ? '<div class="achrow" aria-label="Achievements"></div>' : ''; }
async fillRow(root, delay = 0) {
const el = root.querySelector('.achrow'); if (!el) return;
const list = (this.rowed = this.now.slice()); this.q = this.q.filter((a) => !list.includes(a));
const k = await load(); if (!k || !el.isConnected) return;
el.innerHTML = k.screen.rowHtml(list, k.icons);
const chips = [...el.children]; if (this.g.ui.counted) { chips.forEach((c) => c.classList.add('in')); return; }
chips.forEach((c, i) => { const id = setTimeout(() => { if (!c.isConnected) return; c.classList.add('in'); this.g.sound.ui(list[i] && list[i].tier === 4 ? 'star' : 'tally', i); }, delay + i * 420); (this.g.ui.resTs ||= []).push(id); });
}
async summary() {
const list = this.sum; this.busy = true; const k = await load(); this.busy = false;
const ui = this.g.ui; if (!k) { this.sum = null; return; }
if (this.sum !== list || ui.name !== 'title' || ui.moments.up()) { this.pump(); return; }
this.sum = null;
ui.moments.add({ cls: 'achsum', html: k.screen.sumHtml(this.p, list, k.icons), ms: 5200, sound: 'levelup' });
this.pump();
}
async hundred(again = false) {
this.busy = true; const k = await load(); this.busy = false; if (!k) { this.full = false; return; }
if (!again) { if (!this.place()) { this.pump(); return; } this.full = false; this.p.ach.shown = 1; this.keep(); }
this.q = []; this.drop(); k.screen.hundred(this.g, k.icons);
}
open(from) { return this.g.ui.busyWith('ach:', async () => { const k = await load(); if (!k) { this.g.ui.toast('No signal. Try again.'); return; } this.Sc ||= new k.screen.Screen(this.g, k.icons); this.Sc.open(from); }); }
act(a, d) { if (a === 'ach-hundred') { this.hundred(true); return; } if (this.Sc) this.Sc.act(a, d); }
button() { const n = E.got(this.p), all = LIST.length; return `<button class="icon-btn achbtn ${E.complete(this.p) ? 'full' : ''}" data-act="ach" data-from="title" aria-label="Achievements, ${n} of ${all}">${TROPHY}<b class="num">${n}<small>/${all}</small></b></button>`; }
}

