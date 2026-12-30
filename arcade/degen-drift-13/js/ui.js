
import { VERSION, TEST_BUILD, cityMapOn } from './config.js?v=1.5.4';
import { SWEEP, sweep, sweepSet, sweepTry } from './sweep.js?v=1.5.4';
import { STORE, canSave } from './store.js?v=1.5.4';
import { CARS, PRIZES, CLASSES, STARTERS, carById, bodyOf } from './data/cars.js?v=1.5.4';
import { foeById, foeOn } from './data/foes.js?v=1.5.4';
import { CATEGORIES, COSMETICS, SETUP, SETUP_TABS, category } from './data/upgrades.js?v=1.5.4';
import { BODIES } from './carbodies.js?v=1.5.4';
import { REGIONS, COURSES, DIFF_MAX } from './courses/index.js?v=1.5.4';
import { REGION_TINT, courseList, worldList, pick, mapSvg, courseCard } from './courses/select.js?v=1.5.4';
import * as G from './garage.js?v=1.5.4';
import { ACTIONS, keyName, NOT, fixedElsewhere } from './input.js?v=1.5.4';
import { viewIcon } from './hud.js?v=1.5.4';
import * as ART from './art.js?v=1.5.4';
import { Tips } from './tips.js?v=1.5.4';
import { Ghost } from './ghost.js?v=1.5.4';
import { Duel } from './duel/duelui.js?v=1.5.4';
import { DUELS, RULES } from './duel/duel.js?v=1.5.4';
import * as S from './duel/slips.js?v=1.5.4';
import { SlipsUI, SLIP, HBAR, HWORD } from './duel/slipsui.js?v=1.5.4';
import { portraitHtml } from './duel/foeart.js?v=1.5.4';
import { emit, tally } from './career.js?v=1.5.4';
import { taps } from './loader.js?v=1.5.4';
import { fsOK, isFs, toggleFs, iphoneHint } from './fit.js?v=1.5.4';
import * as EM from './emblems.js?v=1.5.4';
import { levelRow, verdictHtml, starLock, levelLock, xpBlock, reveal, Moments, levelUpHtml, stampsHtml, slamStamps, carBadge, rivalTag, stamped, rank, tierOf, lvHex, crest, regionName } from './levelui.js?v=1.5.4';
import { Share } from './share.js?v=1.5.4';
import * as CB from './classbadges.js?v=1.5.4';
import { barsHtml } from './statbars.js?v=1.5.4';
import { BARS } from './stats.js?v=1.5.4';
import * as AX from './access.js?v=1.5.4';
import * as TF from './tunefigs.js?v=1.5.4';
import { complete } from './ach/engine.js?v=1.5.4';
import { TROPHY } from './ach/live.js?v=1.5.4';
import { activeSlot, SLOT_COUNT } from './slots.js?v=1.5.4';
import { check as checkName, owner, NAME_MAX } from './playername.js?v=1.5.4';
import * as ONB from './onboard.js?v=1.5.4';
export let M2 = null;
export const MENUS2 = ['upright', 'settabs', 'slots2', 'pausecard'].some(sweep) ? import('./menus2.js?v=1.5.4').then((m) => { M2 = m; }) : null;
const FS_ICON = ['<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>'];
const fsLabel = () => (isFs() ? 'Leave full screen' : 'Full screen');
const fsButton = () => (fsOK() ? `<button class="icon-btn fsbtn" data-act="fs" aria-label="${fsLabel()}" title="${fsLabel()}">${FS_ICON[isFs() ? 1 : 0]}</button>` : '');
const HINT_KEY = 'driftline.fshint';
const WB = sweep('worldback') ? import('./worldback.js?v=1.5.4').catch(() => null) : null;
const GEAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.3 3h3.4l.5 2.6 1.9.8 2.2-1.5 2.4 2.4-1.5 2.2.8 1.9 2.6.5v3.4l-2.6.5-.8 1.9 1.5 2.2-2.4 2.4-2.2-1.5-1.9.8-.5 2.6h-3.4l-.5-2.6-1.9-.8-2.2 1.5-2.4-2.4 1.5-2.2-.8-1.9-2.6-.5v-3.4l2.6-.5.8-1.9-1.5-2.2 2.4-2.4 2.2 1.5 1.9-.8z" transform="translate(12 12) scale(0.86) translate(-12 -13.1)" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5M11 5.5L4.5 12l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const twoLines = (s) => { const w = s.split(' '); if (s.length < 13 || w.length < 2) return [s]; const cuts = w.slice(1).map((_, i) => [w.slice(0, i + 1).join(' '), w.slice(i + 1).join(' ')]), len = (c) => Math.max(c[0].length, c[1].length); return cuts.sort((a, b) => len(a) - len(b))[0]; };
const COIN = '<svg class="ico rcoin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="url(#gGold)"/><circle cx="12" cy="12" r="5.8" fill="none" stroke="#5a1f2e" stroke-width="1.8" opacity="0.75"/></svg>';
const HOME = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11.5L12 4l8.5 7.5M6 10v9.5h4.5v-5h3v5H18V10" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const hintGone = () => { try { return STORE.getItem(HINT_KEY) === '1'; } catch (e) { return false; } };
let PZ = null;
export const prizes = () => import('./prizes.js?v=1.5.4').then((m) => (PZ = m)).catch(() => (PZ = 0));
const GOARR = '<svg class="spgoar" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3l9 9-9 9" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="square"/></svg>';
const ROOMS = ['garage', 'shop', 'tuning'];
const SHOW = ['shopcars', 'shopdrive', 'carclear', 'tunecards', 'swatches'].some(sweep);
const setupFig = (v) => { const n = Math.round(v * 10); return n > 0 ? '+' + n : n < 0 ? '\u2212' + -n : '0'; };
const TUNE_ICON = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="0.6"/><circle cx="9" cy="6" r="2.6" fill="currentColor"/><circle cx="16" cy="12" r="2.6" fill="currentColor"/><circle cx="7" cy="18" r="2.6" fill="currentColor"/></svg>';
const ZERO_ICON = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9a8 8 0 1 1-1 5M5 4v5h5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const fmt =(n) => Math.round(n).toLocaleString('en-US');
export const testLabel = () => (TEST_BUILD == null ? '' : TEST_BUILD === true ? `TEST &middot; ${VERSION}` : `TEST v${TEST_BUILD} &middot; ${VERSION}`);
const BIN = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CLOCK = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
export function ago(t, now = Date.now()) {
if (!t) return '';
const m = Math.max(1, Math.round((now - t) / 60000));
if (m < 60) return m + ' MIN';
if (m < 60 * 24) return Math.round(m / 60) + ' H';
if (m < 60 * 24 * 30) return Math.round(m / 1440) + ' D';
const d = new Date(t); return MONTHS[d.getMonth()] + ' ' + d.getDate();
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let cityP = null, CITY = null;
const cityMap = () => (cityP ||= Promise.all([import('./city/map.js?v=1.5.4'), new Promise((ok, no) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `css/citymap.css?v=${VERSION}`; l.onload = ok; l.onerror = (e) => { l.remove(); no(e); }; document.head.appendChild(l); })])
.then(([m]) => (CITY = m), (e) => { cityP = null; throw e; }));
const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
const carName = (id) => { const c = carById(id); return c ? c.name : ''; };
export class UI {
constructor(game) {
this.g = game;
this.el = document.getElementById('screen');
document.body.insertAdjacentHTML('afterbegin', ART.DEFS);
taps(this.el, (b, at) => { if (!this.deaf(at) && !this.twice(b, at)) this.tap(b); });
if (sweep('safetap')) this.el.addEventListener('pointerdown', (e) => { this.pressAt = [e.clientX, e.clientY]; }, true);
if (sweep('bestbuy')) for (const t of ['pointerdown', 'wheel', 'keydown']) addEventListener(t, (e) => { if (this.ord && (t === 'keydown' || (e.target.closest && e.target.closest('.glist')))) this.ord.hands = true; }, { capture: true, passive: true });
this.garageTab = 'perf'; this.tuneTab = 'tires'; this.verTaps = 0;
this.el.addEventListener('input', (e) => {
if (e.target.id === 'pname') { this.nameLive(); return; }
const d = e.target.dataset || {};
if (d.vol) { this.g.setVolume(d.vol, Number(e.target.value)); if (sweep('settabs')) M2.vol(e.target); return; }
const k = d.setup; if (!k) return; G.carState(this.g.progress).setup[k] = Number(e.target.value); this.g.afterGarageChange(); if (!this.tuned) { this.tuned = true; tally(this.g.progress, 'tunes'); emit('tune', { p: this.g.progress }); } this.tuneSlid(e.target);
});
addEventListener('contextmenu', (e) => { if ((this.g.input.touch || e.pointerType === 'touch') && !(e.target.closest && e.target.closest('input, textarea'))) e.preventDefault(); });
this.el.addEventListener('keydown', (e) => { if (e.target.id === 'pname' && e.key === 'Enter') { e.preventDefault(); const b = this.el.querySelector('[data-act="nameok"], [data-act="namesave"]'); if (b && !b.disabled) this.tap(b); } });
this.tips = new Tips(game); this.ghost = new Ghost(game);
this.duel = new Duel(game, this);
this.slips = new SlipsUI(this);
if (sweep('steady')) {
document.addEventListener('pointerdown', (e) => { if (this.resEnd && !this.moments.up() && !(e.target.closest && e.target.closest('[data-act]'))) this.skipCount(); }, true);
document.addEventListener('keydown', (e) => { if (this.resEnd && !this.g.nav && !e.repeat && !(e.target.closest && e.target.closest('button')) && /^(Enter|Space)$/.test(e.code) && !this.moments.up() && this.skipCount()) e.preventDefault(); }, true);
}
this.moments = new Moments(this); this.share = new Share(this);
game.hud.attach(this.ghost);
const fsSync = () => { for (const b of this.el.querySelectorAll('[data-act="fs"]')) { b.innerHTML = FS_ICON[isFs() ? 1 : 0]; b.title = fsLabel(); b.setAttribute('aria-label', fsLabel()); } };
for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, fsSync);
}
hold(ms) { if (sweep('thumbguard')) this.holdT = [performance.now(), ms]; }
asked() { this.askT = performance.now(); requestAnimationFrame(() => { this.askT = performance.now(); }); }
deaf(at = Infinity) { const H = this.holdT; return !!H && Math.min(at, performance.now()) < H[0] + H[1]; }
paid(ms = 900) { if (!sweep('safetap')) return; const S = this.shut = { t: performance.now() + ms, at: this.pressAt || [0, 0], key: this.byKey };
setTimeout(() => {
const e = S.key ? this.el.querySelector('.nsel') || document.activeElement : document.elementFromPoint(S.at[0], S.at[1]), b = e && this.el.contains(e) && e.closest('[data-act]'); if (S.key) S.el = b; if (!b || !/^(buy|buycos|buycar|repair|sellcar)$/.test(b.dataset.act)) return;
b.classList.add('shut'); const wait = () => { const n = S.t - performance.now(); if (n > 0) setTimeout(wait, n + 5); else b.classList.remove('shut'); }; wait();
}, S.key ? 60 : 0);
}
twice(b, at) {
const S = this.shut, a = b.dataset.act, t = at ?? performance.now(); this.byKey = at === undefined;
if (this.slideT > t && b.closest('.glist')) return true;
if (!S || t >= S.t || !/^(buy|buycos|buycar|repair|sellcar)$/.test(a)) return false;
if (S.key ? S.el !== undefined && S.el !== b : at !== undefined && Math.hypot(this.pressAt[0] - S.at[0], this.pressAt[1] - S.at[1]) > 48) return false;
S.t = Math.max(S.t, t + 450); return true;
}
tap(b) {
const d = b.dataset, key = d.act + ':' + (d.id || d.car || '');
if (this.busy) { if (key !== this.busy) this.queued = [d.act, d]; return; }
this.g.sound.ui('click'); this.act(d.act, d);
}
async busyWith(key, work) {
this.busy = key; this.queued = null;
try { await work(); } finally { this.busy = null; }
const q = this.queued; this.queued = null;
if (q) { this.g.sound.ui('click'); this.act(q[0], q[1]); }
}
clear(stay = false) {
if (ROOMS.includes(this.name)) { const L = this.el.querySelector('.glist'); if (L) (this.listTops ||= {})[this.listKey] = L.scrollTop; if (!stay) { this.newCar = null; this.sellAsk = null; this.view = null; this.preview = null; this.wear = null; this.lookAt = null; if (this.g.stageCar) this.g.stageCar(this.g.progress.car); if (this.g.leaveGarage) this.g.leaveGarage(); } }
if (this.name === 'pick' && this.g.leavePick) this.g.leavePick();
if (this.duel && !this.duel.active) this.duel.hideRival();
if (this.name === 'courses') this.keepListPlace();
if (this.moments) this.moments.clear(); clearTimeout(this.toastT); if (this.slips) this.slips.hide();
if (this.g.input) this.g.input.capturing = null;
if (this.name === 'pause' && sweep('pausecard')) this.g.hud.root.classList.remove('held');
if (CITY) CITY.unmountCity();
this.el.innerHTML = ''; this.el.className = 'screen'; this.name = null; this.shownAt = performance.now(); this.holdT = null;
if (WB) WB.then((m) => m && m.hide());
if (this.g.backdrop) this.g.backdrop(false); for (const id of this.resTs || []) clearTimeout(id); this.resTs = []; this.resEnd = null; this.barsEnd = null; this.counted = false; this.purse = null;
}
back() {
if (!this.name || this.name === 'start' || this.busy || this.g.input.capturing) return;
if (/^(results|duel-)/.test(this.name) && performance.now() - this.shownAt < 900) return;
{ const h = this.el.querySelector('.achfull'); if (h) { h._end(); return; } }
if (this.slips.up()) { if (performance.now() > (this.slips.deafTo || 0)) this.slips.end(); return; }
if (this.nameKeys(false)) return;
if (this.moments.up()) { this.moments.next(); return; }
const b = this.el.querySelector('[data-back]');
if (b && !b.disabled) this.tap(b);
}
launch(act, kind) { return this.busyWith(act + ':', () => this.g.launch(kind)); }
openRoom(place, show) { return this.busyWith(place + ':', () => this.g.openRoom(place, show)); }
act(a, d) {
this.inputAt = performance.now();
const g = this.g;
switch (a) {
case 'drive': if (G.needsPick(g.progress)) { this.openPick('courses'); break; } this.worlds(); break;
case 'golast': { const c = this.lastCourse(); if (!c) { this.worlds(); break; } g.choose(c.id); this.region = c.region; this.launch('golast', 'run'); break; }
case 'worlds': this.worlds(); break;
case 'sweep': sweepSet(d.k, d.v === '1'); location.reload(); break;
case 'goracing': this.region = this.zone(); this.courses(); break;
case 'region': this.region = d.region; this.listPlace = null; this.courses(); break;
case 'citylock': if (CITY) CITY.shake(this, d.region); break;
case 'proving': { const f = this.provingGrounds(); if (f) f(); break; }
case 'pginv': ONB.accept(this, d.where); break;
case 'pginvx': ONB.dismiss(this); break;
case 'godrift': ONB.goDrift(this); break;
case 'gopractice': ONB.goPractice(this); break;
case 'pick': pick(this, d.id); break;
case 'garage': if (G.needsPick(g.progress)) { this.openPick('garage'); break; } this.openRoom('garage', () => this.garage()); break;
case 'shop': if (G.needsPick(g.progress)) { this.openPick('shop'); break; } this.openRoom('shop', () => this.shop()); break;
case 'tuning': this.tuned = false; this.tuning(); break;
case 'ttab': this.tuneTab = d.tab; this.tuning(); break;
case 'treads': if (this.sr) { this.sr.all = !this.sr.all; this.sr.show(true); } break;
case 'togarage': if (d.cat) { this.garageTab = 'perf'; this.preview = G.nextLevel(g.progress, d.cat) ? d.cat : null; } this.garage(); if (d.cat) this.showPart(d.cat); break;
case 'unlock':
if (d.kind === 'car') { this.openRoom('shop', () => { this.view = d.id; this.shop(); }); break; }
this.openRoom('garage', () => this.act('togarage', { cat: d.id })); break;
case 'newgame': this.delAsk = null; if (sweep('slots2') && !G.slots().some((x) => x.filled)) { this.slotMode = 'new'; this.openSlot(1); break; } this.slots('new'); break;
case 'continue': this.delAsk = null; this.slots('continue'); break;
case 'tostart': this.delAsk = null; g.toStart(); break;
case 'slot': this.openSlot(Number(d.id)); break;
case 'slotdel': {
const n = Number(d.id);
if (this.delAsk !== n) { this.delAsk = n; this.slots(this.slotMode); this.asked(); break; }
if (sweep('slots2') && performance.now() - this.askT < 350) break;
this.delAsk = null; if (G.deleteSlot(n)) g.sound.ui('buy');
if (this.slotMode === 'continue' && !G.slots().some((x) => x.filled)) g.toStart(); else this.slots(this.slotMode);
break;
}
case 'pickback': if (!G.slotInfo(activeSlot()).filled) this.nameAsk(); else g.toTitle(); break;
case 'nameok': { const v = this.nameValue(), c = checkName(v); if (!c.ok) { this.nameLive(c.why === 'empty' ? c.msg : null); break; } G.setName(g.progress, v); this.openPick('courses'); break; }
case 'namekey': this.nameKey(d.k); break;
case 'nameskip': G.setName(g.progress, null); this.openPick('courses'); break;
case 'nameback': g.toStart(); if (sweep('slots2') && !G.slots().some((x) => x.filled)) break; this.slots('new'); break;
case 'namesave': { const v = this.nameValue(), c = G.setName(g.progress, v); if (!c.ok) { this.nameLive(); break; } G.saveProgress(g.progress); g.sound.ui('buy'); this.settings(this.from); emit('name', { p: g.progress }); break; }
case 'pickride': if (G.pickStarter(g.progress, d.car)) { emit('car', { p: g.progress, how: 'pick', id: d.car }); g.sound.ui('buy'); g.leavePick(); g.afterGarageChange(); if (this.pickNext !== 'courses') { const next = this.pickNext; g.toTitle(); this.act(next, {}); } else { g.toTitle(); ONB.afterPick(this); } } break;
case 'view': if (d.car !== this.newCar) this.newCar = null; this.view = d.car; this.sellAsk = this.sellAsk === d.car ? this.sellAsk : null; this.shop(); break;
case 'part': this.preview = this.preview === d.cat ? null : d.cat; this.garage(); break;
case 'settings': this.settings(d.from || 'title'); break;
case 'title': g.toTitle(); break;
case 'start': if (!G.courseLock(g.progress, g.cardCourse)) this.launch('start', 'run'); break;
case 'retry': this.launch('retry', 'run'); break;
case 'resume': g.resume(); break;
case 'resetcar': g.resume(); g.resetCar(); break;
case 'restart': if (this.duel.active) this.duel.restartLeg(); else g.startRun(); break;
case 'pcourses': { if (this.duel.active) { if (this.duel.slips) break; this.duel.cancel(); } const r = g.course.region; g.toTitle(); this.region = r; this.courses(); break; }
case 'quit': if (this.duel.active) { if (this.duel.slips) break; this.duel.cancel(); } g.toTitle(); break;
case 'boss': { const F = foeById(d.foe); if (!F) break; g.choose(F.course); this.region = F.region; this.slips.open(F.id); break; }
case 'duel': { const c = g.cardCourse; if (!G.courseLock(g.progress, c) && DUELS[c.id]) this.slips.open(DUELS[c.id].foe); break; }
case 'stakecar': this.slips.table(d.foe, d.car); break;
case 'share': this.share.go(g.progress); tally(g.progress, 'shares'); emit('share', { p: g.progress }); break;
case 'duel-next': this.duel.next(); break;
case 'back': if (d.to === 'pause') this.pause(); else if (d.to === 'course') this.course(); else if (d.to === 'courses') this.courses(); else if (d.to === 'worlds') this.worlds(); else if (d.to === 'stake' && this.slips.foe) this.slips.table(this.slips.foe); else g.toTitle(); break;
case 'tab': this.lookAt = null; this.garageTab = d.tab; this.preview = null; this.wear = null; this.garage(); break;
case 'buy': { const F = g.gfx, was = F && F.before(d.cat); this.rowsHold(true); let ok = false; if ((ok = G.buyLevel(g.progress, d.cat))) { emit('part', { p: g.progress, cat: d.cat, tier: G.carState(g.progress).levels[d.cat], car: g.progress.car }); g.sound.ui('buy'); g.afterGarageChange(); this.preview = null; this.paid(); } this.garage(); if (ok && F) F.bought(was, { kind: 'part', cat: d.cat }); break; }
case 'cos': {
this.lookAt = d.cos; const w = Object.assign({}, this.wear), own = G.carState(g.progress).owned[d.cos].includes(d.opt);
if (own) { delete w[d.cos]; if (G.carState(g.progress).pick[d.cos] !== d.opt && G.buyCosmetic(g.progress, d.cos, d.opt)) g.afterGarageChange(); }
else if (w[d.cos] === d.opt) { delete w[d.cos]; this.lookAt = null; } else w[d.cos] = d.opt;
this.wear = Object.keys(w).length ? w : null; this.garage(); break;
}
case 'buycos': { const F = g.gfx, was = F && F.before(); let ok = false; if (this.wear && this.wear[d.cos] === d.opt && (ok = G.buyCosmetic(g.progress, d.cos, d.opt))) { const w = Object.assign({}, this.wear); delete w[d.cos]; this.wear = Object.keys(w).length ? w : null; emit('look', { p: g.progress, cos: d.cos, opt: d.opt, car: g.progress.car }); g.sound.ui('buy'); g.afterGarageChange(); this.paid(); } this.garage(); if (ok && F) F.bought(was, { kind: 'look', cos: d.cos, opt: d.opt }); break; }
case 'repair': { const F = g.gfx, was = F && F.before(); let ok = false; if ((ok = G.repair(g.progress, d.patch === '1'))) { emit('repair', { p: g.progress }); g.sound.ui('buy'); g.afterGarageChange(); this.paid(); } this.garage(); if (ok && F) F.bought(was, { kind: 'repair' }); break; }
case 'fixup': if (G.repair(g.progress, d.patch === '1')) { emit('repair', { p: g.progress }); g.sound.ui('buy'); g.afterGarageChange(); } this.fixed(); if (sweep('safetap')) this.holdT = [performance.now(), 450]; break;
case 'paylines': { const b = this.el.querySelector('.rpay'); if (b) b.querySelector('.rpb').setAttribute('aria-expanded', b.classList.toggle('open')); break; }
case 'buycar': this.swapCar('buycar', d.car, () => { const F = g.gfx, was = F && F.before(); let ok = false; if ((ok = G.buyCar(g.progress, d.car))) { emit('car', { p: g.progress, how: 'buy', id: d.car }); g.sound.ui('buy'); g.afterGarageChange(); this.view = d.car; this.newCar = d.car; this.paid(); } this.shop(); if (ok && F) F.bought(was, { kind: 'car', name: carById(d.car).name }); }); break;
case 'sellcar': {
if (!G.canSell(g.progress, d.car)) break;
if (this.sellAsk !== d.car) { this.sellAsk = d.car; this.paid(500); this.shop(); break; }
const mine = g.progress.car === d.car, sell = () => { this.sellAsk = null; if (G.sellCar(g.progress, d.car)) { emit('car', { p: g.progress, how: 'sell', id: d.car }); g.sound.ui('buy'); g.afterGarageChange(); this.paid(); if (mine) this.view = g.progress.car; } this.shop(); };
if (mine) this.swapCar('sellcar', G.nextDrive(g.progress, d.car), sell, d.car); else sell();
break;
}
case 'drivecar': this.swapCar('drivecar', d.car, () => { if (G.switchCar(g.progress, d.car)) { g.afterGarageChange(); this.preview = null; this.wear = null; if (d.stay && g.gfx) g.gfx.flare(); } if (d.stay) { this.view = d.car; this.sellAsk = null; this.shop(); } else this.garage(); }); break;
case 'keys': this.busyWith('keys:' + d.car, async () => {
const M = await prizes(); if (!G.switchCar(g.progress, d.car)) return;
await g.busy('Bringing out the ' + carById(d.car).name, async () => { g.afterGarageChange(); g.enterGarage(); this.garage(); if (M) g.prize = new M.Reveal(g, d.car); });
if (g.prize) await g.prize.done; this.queued = null;
}); break;
case 'setup-zero': G.carState(g.progress).setup[d.id] = 0; g.afterGarageChange(); this.tuning(); break;
case 'setup-reset': { const st = G.carState(g.progress); for (const k of Object.keys(st.setup)) st.setup[k] = 0; g.afterGarageChange(); this.tuning(); break; }
case 'set': this.setKey = d.key; g.setSetting(d.key, d.val === 'true' ? true : d.val === 'false' ? false : d.val); this.settings(this.from); break;
case 'stab': M2.settingsTab(this, d.tab, this.setTab); break;
case 'rebind': if (sweep('settabs')) { M2.rebind(this, d.a); break; } {
const b = this.el.querySelector(`[data-act="rebind"][data-a="${d.a}"]`), I = g.input, mine = b && b.classList.contains('wait'); I.letGo(); if (!b || mine) break;
const was = b.textContent, undo = () => { b.textContent = was; b.classList.remove('wait'); }; b.textContent = 'Press a key'; b.classList.add('wait');
const hear = (code) => {
if (code && (NOT.test(code) || fixedElsewhere(d.a, code))) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); I.capture(hear, undo); return; }
if (code) g.setSetting('keys', Object.assign({}, g.settings.keys, { [d.a]: code })); if (this.name === 'settings') this.settings(this.from);
};
I.capture(hear, undo); break; }
case 'keys-reset': g.setSetting('keys', {}); this.settings(this.from); break;
case 'info': { const m = this.el.querySelector(`.note.more[data-i="${d.i}"]`), b = this.el.querySelector(`.ib[data-i="${d.i}"]`); if (m) { m.hidden = !m.hidden; if (b) b.setAttribute('aria-expanded', String(!m.hidden)); } break; }
case 'tips-again': this.tips.again(); d.done = '1'; this.settings(this.from); break;
case 'tilt-centre': g.input.centreTilt(); break;
case 'reset-progress': if (g.state === 'paused') break; if (d.sure === '1') { if (sweep('settabs') && performance.now() - this.askT < 350) break; g.resetProgress(); this.settings(this.from); } else { d.sure = '1'; this.asked(); this.el.querySelector('[data-act="reset-progress"]').dataset.sure = '1'; this.el.querySelector('[data-act="reset-progress"]').textContent = 'Tap again to erase'; } break;
case 'ach': g.ach.open(d.from); break;
case 'ach-view': if (!sweep('achgrid')) break;
case 'ach-tab': case 'ach-pick': case 'ach-hundred': g.ach.act(a, d); break;
case 'ver': if (++this.verTaps >= 5) { this.verTaps = 0; g.debug.toggle(); } break;
case 'fs': toggleFs(); break;
case 'fshint-x': { try { STORE.setItem(HINT_KEY, '1'); } catch (e) { } const h = this.el.querySelector('.fshint'); if (h) h.remove(); break; }
}
}
swapCar(act, id, change, key = id) {
if (id === this.g.progress.car || this.g.carMesh.bodyId === bodyOf(id)) { change(); return; }
if (this.g.gfx && this.g.gfx.on.swap && this.g.state === 'garage') { for (const e of this.el.querySelectorAll('.gcar')) e.classList.toggle('cur', e.dataset.car === id); return this.busyWith(act + ':' + key, () => this.g.gfx.swap(change)); }
return this.busyWith(act + ':' + key, () => this.g.busy('Bringing out the ' + carById(id).name, async () => change()));
}
keepListPlace() { const b = this.el.querySelector('.clist .pbody'); if (b) this.listPlace = { region: this.region || this.g.cardCourse.region, top: b.scrollTop }; }
start() {
this.clear(); this.name = 'start'; this.g.backdrop(true);
const any = G.slots().some((x) => x.filled);
this.el.innerHTML = `<div class="title-wrap on-art startmenu">
      <div class="menu">
        <button class="btn ${any ? '' : 'primary'}" data-act="newgame">New game</button>
        ${any ? '<button class="btn primary" data-act="continue">Continue</button>' : ''}
        <button class="btn" data-act="settings" data-from="start">Settings</button>
        ${fsButton()}
      </div>
      ${canSave() ? '' : '<div class="nosave" role="status"><span aria-hidden="true">&#9888;</span> NOT SAVING</div>'}
      <div class="ver" data-act="ver">REIMERTEK STUDIOS &middot; ${testLabel() ? `<span class="testbuild">${testLabel()}</span>` : 'v' + VERSION}</div>
    </div>`;
}
slots(mode = this.slotMode || 'continue') {
const again = this.name === 'slots';
this.clear(); this.name = 'slots'; this.slotMode = mode; this.g.backdrop(true, true);
const all = G.slots(), full = all.every((x) => x.filled);
if (sweep('slots2')) { M2.slots(this, mode, all, { ago, BIN, CLOCK, again }); return; }
const card = (x) => {
const usable = mode === 'new' ? !x.filled : x.filled, del = x.filled && (mode === 'continue' || full), ask = this.delAsk === x.n;
const inner = x.filled
? `<span class="sltop"><span class="slrank">${rank(x.level, 34)}</span>${x.full ? `<span class="slfull">${SlipsUI.crown(22)}${ART.title('100%', 'slf', 'hot')}</span>` : x.champ ? SlipsUI.crown(22) : ''}</span>
          ${x.name ? `<span class="slname">${ART.title(x.name, 'slnm', 'pink')}</span>` : ''}<span class="slcar">${carBadge(x.car)}</span>
          <span class="slmeta">${CB.badge(x.type, 16)}<span class="slstars">${EM.star(15)}<b class="num">${x.stars}</b><small class="num">/${COURSES.length * 3}</small></span><span class="sllast">${CLOCK}<b class="num">${ago(x.last)}</b></span></span>`
: `<span class="slempty">${ART.title('EMPTY', 'slet', mode === 'new' ? 'chrome' : 'grey')}</span>`;
return `<div class="slot ${x.filled ? 'full' : 'empty'} ${usable ? 'go' : 'grey'} ${del ? 'hasdel' : ''} ${ask ? 'ask' : ''}">
        <button class="slotgo" data-act="slot" data-id="${x.n}" ${usable ? '' : 'disabled'} aria-label="${x.filled ? (x.name ? esc(x.name) + ', level ' : 'Level ') + x.level : 'Empty'}"><span class="sln">${ART.title(String(x.n), 'slnum', usable ? 'gold2' : 'grey')}</span>${inner}</button>
        ${del ? `<button class="btn small slotdel ${ask ? 'primary' : ''}" data-act="slotdel" data-id="${x.n}" aria-label="${ask ? 'Sure?' : 'Delete'}">${ask ? 'Sure?' : BIN}</button>` : ''}
      </div>`;
};
this.el.innerHTML = `<div class="sheet panel slotsheet fp">${ART.title(mode === 'new' ? 'NEW GAME' : 'CONTINUE')}
      <div class="slotrow ${all.some((x) => x.filled && (mode === 'continue' || full)) ? 'dels' : ''}">${all.map(card).join('')}</div>
      <div class="pfoot"><button class="btn back" data-act="tostart" data-back>Back</button></div></div>`;
}
openSlot(n) {
const g = this.g, x = G.slotInfo(n);
if (this.slotMode === 'new') { if (x.filled) return; this.delAsk = null; g.useSlot(n, true); this.nameAsk(); return; }
if (!x.filled) return;
this.delAsk = null;
const go = () => { g.useSlot(n); g.toTitle(); ONB.returned(this); };
if (g.carMesh.bodyId === bodyOf(x.car)) { go(); return; }
return this.busyWith('slot:' + n, () => g.busy('Bringing out the ' + carById(x.car).name, async () => go()));
}
nameAsk() {
this.clear(); this.name = 'name'; this.keysShut = false; this.g.backdrop(true, true);
const cur = this.g.progress.name || '';
this.el.innerHTML = `<div class="sheet panel namesheet fp">
      <div class="nsign" aria-hidden="true"></div>
      <label class="namebox">${this.nameInput(cur, 'YOUR NAME')}</label>
      <div class="nmsg" role="status" aria-live="polite"></div>
      <div class="pfoot"><button class="btn back" data-act="nameback" data-back>Back</button><span class="pgrow"></span><button class="btn" data-act="nameskip">Skip</button><button class="btn primary" data-act="nameok">Next</button></div></div>`;
if (!this.g.input.touch) { const i = this.el.querySelector('#pname'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
this.nameLive(); const nav = this.g.nav; if (nav && nav.on && nav.dev === 'pad') this.nameKeys(true);
}
nameKeys(on) {
const box = this.el.querySelector('.namebox'), up = this.el.querySelector('.namekeys'), nav = this.g.nav; if (!box || !!up === on) return false;
if (on) {
const key = (k, face, say) => `<button class="nk" data-act="namekey" data-k="${k === "'" ? '&#39;' : k}" aria-label="${say || k}">${face || k}</button>`;
(box.closest('.namerow') || box).insertAdjacentHTML('afterend', `<div class="namekeys">${[..."ABCDEFGHIJKLMNOPQRSTUVWXYZ'-"].map((k) => key(k, null, k === "'" ? 'Apostrophe' : k === '-' ? 'Hyphen' : k)).join('')}${key(' ', '<i class="nksp"></i>', 'Space')}${key('del', '<svg viewBox="0 0 24 16" width="22" height="15" aria-hidden="true"><path d="M8 1h14v14H8L1.5 8zM11.5 5l6 6m0-6l-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>', 'Delete')}${[...'1234567890'].map((k) => key(k)).join('')}</div>`);
this.el.querySelector('.sheet').classList.add('keysup'); if (nav) nav.select(this.el.querySelector('.nk'));
} else {
up.remove(); this.el.querySelector('.sheet').classList.remove('keysup'); this.keysShut = true;
if (nav && nav.on) nav.select((this.name === 'name' && [...this.el.querySelectorAll(this.nameValue().trim() ? '[data-act="nameok"]' : '[data-act="nameskip"]')].find((b) => !b.disabled)) || this.el.querySelector('#pname'));
}
return true;
}
nameKey(k) {
const i = this.el.querySelector('#pname'); if (!i) return; const v = i.value;
if (k === 'del') i.value = v.slice(0, -1); else if ([...v].length >= NAME_MAX || (k === ' ' && (!v || v.endsWith(' ')))) return; else i.value = v + k;
this.nameLive();
}
nameDone() { const b = this.el.querySelector('[data-act="nameok"], [data-act="namesave"]'); if (b && !b.disabled) this.tap(b); else if (b && b.dataset.act === 'namesave') this.nameKeys(false); }
nameInput(cur, ph) { return `<input id="pname" type="text" value="${esc(cur)}" placeholder="${ph}" maxlength="24" autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false" enterkeyhint="done" aria-label="Your name"><span class="ncount num"></span>`; }
nameValue() { const i = this.el.querySelector('#pname'); return i ? i.value : ''; }
nameLive(say = null) {
const v = this.nameValue(), c = checkName(v), n = [...v.trim()].length;
const sign = this.el.querySelector('.nsign'), text = owner(c.ok ? c.name : null) + ' GARAGE';
if (sign && sign.dataset.text !== text) { sign.dataset.text = text; sign.innerHTML = ART.title(text, 'nsart', 'pink'); }
const cnt = this.el.querySelector('.ncount'); if (cnt) { cnt.textContent = n + '/' + NAME_MAX; cnt.classList.toggle('over', n > NAME_MAX); }
const msg = this.el.querySelector('.nmsg'); if (msg) { msg.textContent = say || (c.ok || c.why === 'empty' ? '' : c.msg); msg.classList.toggle('on', !!msg.textContent); }
const next = this.el.querySelector('[data-act="nameok"]'); if (next) next.disabled = !c.ok && c.why !== 'empty';
const save = this.el.querySelector('[data-act="namesave"]'); if (save) save.disabled = !(c.ok || c.why === 'empty') || (c.ok ? c.name : null) === (this.g.progress.name || null);
}
title() {
this.clear(); this.name = 'title'; this.g.backdrop(true);
const p = this.g.progress;
const touch = this.g.input.touch;
const big = sweep('bigcontinue');
const hint = iphoneHint() && !hintGone() ? '<div class="fshint">For full screen: Share &rarr; Add to Home Screen<button data-act="fshint-x" aria-label="Dismiss">&times;</button></div>' : '';
this.el.innerHTML = `<div class="title-wrap on-art${big ? ' tbig' : ''}">
      ${complete(p) ? `<div class="champrow full">${SlipsUI.crown(30)}${ART.title('100%', 'chmp', 'hot')}${SlipsUI.crown(30)}</div>` : p.champ ? `<div class="champrow">${SlipsUI.crown(26)}${ART.title('GAME WON', 'chmp', 'gold2')}</div>` : ''}${levelRow(p, { extra: this.g.ach ? this.g.ach.button() : '' }).replace('class="lvrow"', `class="lvrow ${complete(p) ? 'full' : ''}"`)}
      <div class="menu${this.lastCourse() ? ' six' : ''}">
        ${this.driveButtons()}
        <button class="btn" data-act="garage">Garage</button>
        <button class="btn" data-act="shop">Car shop</button>
        ${big ? `<div class="ttop"><button class="btn tico" data-act="settings" data-from="title" aria-label="Settings">${GEAR}<span>Settings</span></button><button class="btn back tback tico" data-act="tostart" data-back aria-label="Back">${ARROW}<span>Back</span></button>${fsButton()}</div>` : `<button class="btn" data-act="settings" data-from="title">Settings</button>
        <button class="btn back tback" data-act="tostart" data-back>Back</button>
        ${fsButton()}`}
      </div>
      ${touch ? '' : this.keyHint()}
      ${big ? '<div class="tfoot">' : ''}${hint}<div class="ver" data-act="ver">REIMERTEK STUDIOS &middot; ${testLabel() ? `<span class="testbuild">${testLabel()}</span>` : 'v' + VERSION}</div>${big ? '</div>' : ''}
    </div>`;
ONB.landed(this, 'title');
if (SHOW) this.showroom();
if (cityMapOn()) cityMap().catch(() => {});
}
keyHint() {
const k = (a) => keyName(this.g.input.keysFor(a)[0]), four = ['up', 'left', 'down', 'right'].map(k);
const cap = (keys, word) => `<span class="kc">${keys.map((x) => `<kbd>${esc(x)}</kbd>`).join('')}<small>${word}</small></span>`;
return `<div class="keycaps">${cap(four.every((x) => x.length === 1) ? [four.join('')] : four, 'DRIVE')}${cap([k('hand')], 'HANDBRAKE')}${cap([k('reset')], 'RESET')}${cap([k('pause')], 'PAUSE')}</div>`;
}
worlds() {
if (cityMapOn()) { this.city(); return; }
this.clear(); this.name = 'worlds'; this.el.classList.add('dim');
this.el.innerHTML = worldList(this);
ONB.landed(this, 'worlds');
}
city() {
const show = () => {
this.clear(); this.name = 'worlds'; this.el.classList.add('city'); this.g.backdrop(true, true);
this.el.innerHTML = CITY.cityHtml(this); CITY.mountCity(this);
ONB.landed(this, 'worlds');
};
if (CITY) { show(); return; }
this.busyWith('city:', () => cityMap().then(show, () => { this.clear(); this.name = 'worlds'; this.el.classList.add('dim'); this.el.innerHTML = worldList(this); }));
}
lastCourse() {
const g = this.g, p = g.progress; if (G.needsPick(p)) return null;
const c = COURSES.find((x) => x.id === p.lastCourse) || [...COURSES].reverse().find((x) => p.best && p.best[x.id]) || null;
return c && !G.courseLock(p, c) ? c : null;
}
driveButtons() {
const c = this.lastCourse();
if (sweep('bigcontinue')) return c ? `<button class="btn primary go big" data-act="golast" aria-label="Continue: ${esc(c.name)}">${mapSvg(c, 64, 46, 'ctrk')}<span class="gtx"><small>CONTINUE</small>${twoLines(c.name).map((x) => ART.title(x, '', 'gold2')).join('')}</span></button><button class="btn" data-act="drive">Worlds</button>`
: `<button class="btn primary go big lone" data-act="drive" aria-label="Drive">${ART.title('DRIVE', '', 'gold2')}</button>`;
return c ? `<button class="btn primary go cont" data-act="golast" aria-label="Continue: ${esc(c.name)}"><small>CONTINUE</small><span>${esc(c.name)}</span></button><button class="btn" data-act="drive">Worlds</button>`
: '<button class="btn primary go" data-act="drive">Drive</button>';
}
provingGrounds() {
for (const o of [this, this.g, typeof window !== 'undefined' ? window : null]) if (o && typeof o.openProvingGrounds === 'function') return () => o.openProvingGrounds();
return null;
}
worldBack(id, card = false) { if (!WB) return; this.el.classList.add('wb'); this.g.backdrop(true, true); WB.then((m) => m && m.show(id, card)); }
courses() {
this.clear(); this.name = 'courses'; this.el.classList.add('dim'); this.worldBack(this.region || this.g.cardCourse.region);
this.el.innerHTML = courseList(this);
const P = this.listPlace, b = this.el.querySelector('.clist .pbody');
if (P && b && P.region === (this.region || this.g.cardCourse.region)) b.scrollTop = P.top;
}
course() {
this.clear(); this.name = 'course'; this.el.classList.add('dim');
const g = this.g, c = g.cardCourse, track = g.cardTrack(), p = g.progress, rate = G.rating(p), best = p.best[c.id], region = REGIONS.find((r) => r.id === c.region), lock = G.courseLock(p, c);
if (g.chosen) g.backdrop(true, true);
this.worldBack(c.region, true);
if (sweep('coursecard')) { this.el.innerHTML = courseCard(this); return; }
const tierRow = (label, pts, got, icon, cls = '') => `<div class="tier ${got ? 'got' : ''} ${cls}">${icon}<span>${label}</span><span class="pts num">${fmt(pts)}</span></div>`;
const bs = best ? best.score : 0, bst = best ? best.stars : 0, btop = !!(best && best.top);
this.el.innerHTML = `<div class="card panel fp"><div class="pbody">
      <div>
        <div class="kicker">${esc(region ? region.name.toUpperCase() : '')} &middot; COURSE ${c.number || 1} OF ${COURSES.length}</div>
        ${ART.title(c.name, 'ctitle')}
        <div class="cfacts">${mapSvg(c, 120, 72, 'cmap small')}
          <span class="fact"><b class="num">${(track.length / 1000).toFixed(2)}</b>KM</span>
          <span class="fact"><b class="num">${track.zones.length}</b>ZONES</span>
          <span class="fact"><b class="num">${c.difficulty}</b>DIFFICULTY</span></div>
        <div class="meter"><div class="row"><span>${esc(carById(p.car).name)} ${CB.badge(carById(p.car).type, 14)} RATING <b class="num">${rate}</b></span><span>DIFFICULTY <b class="num">${c.difficulty}</b></span></div>
          <div class="bar"><i style="width:${(100 * c.difficulty / DIFF_MAX).toFixed(1)}%;background:linear-gradient(90deg,#ffb347,#ff4f6a)"></i><b style="left:calc(${(100 * Math.min(rate, DIFF_MAX) / DIFF_MAX).toFixed(1)}% - 1px)"></b></div>
          ${lock ? starLock(lock) : verdictHtml(p, c)}</div>
      </div>
      <div>
        <div class="kicker">TARGETS${best ? ` &middot; BEST <span class="num">${fmt(bs)}</span>` : ''}</div>
        <div class="tiers">
          ${[1, 2, 3].map((n) => tierRow(`<span class="tstars" role="img" aria-label="${['One star', 'Two stars', 'Three stars'][n - 1]}">${ART.star(bst >= n, 20).repeat(n)}</span>`, c.stars[n - 1], bst >= n, '')).join('')}
          ${tierRow('DEGENERATE', c.degenerate, btop, ART.degenerateBadge('tierbadge').replace('<svg', '<svg width="20" height="20"'), 'deg')}
        </div>
        ${this.ghost.has(c) ? '<p class="note tag">GHOST ON</p>' : ''}
      </div></div>
      <div class="pfoot"><button class="btn primary" data-act="start" ${lock ? 'disabled' : ''}>${lock ? starLock(lock) : 'Start run'}</button><button class="btn" data-act="garage">Garage</button><button class="btn" data-act="back" data-to="courses" data-back>Back</button></div></div>`;
}
legRows(L, who) {
const sg = (v) => (v >= 0 ? '+' : '−') + Math.abs(v).toLocaleString('en-US');
return `<span>Your lead, held</span><span>+${L.you.toLocaleString('en-US')}</span><span>${esc(who)}'s lead, held</span><span>−${L.rival.toLocaleString('en-US')}</span>
      <span>Furthest ahead / behind</span><span>${Math.max(0, L.best || 0)} m / ${Math.max(0, -(L.worst || 0))} m</span>
      <span>Contact you caused</span><span>${L.contacts}${L.pen ? ' (−' + L.pen.toLocaleString('en-US') + ')' : ''}</span><span><b>Leg</b></span><span class="lscore ${L.score >= 0 ? 'up' : 'down'}">${sg(L.score)}</span>`;
}
readyPrizes() { if (!PZ && PZ !== 0) prizes(); }
duelLeg(L, duel) {
if (sweep('duelbars') && !PZ && PZ !== 0) { prizes().then(() => this.duelLeg(L, duel)); return; }
const rows = sweep('duelbars') && PZ ? PZ.rowsOf(duel.legs) : null;
const V = sweep('verdict'); this.clear(); this.hold(900); this.name = 'duel-leg'; this.el.classList.add('dim'); if (V) this.el.classList.add('aside');
const D = duel.cfg(), who = esc(D.who), sd = duel.legNo === 2, tot = duel.legs.reduce((a, l) => a + l.score, 0), lead = sd && tot < 0;
const n = (v) => Math.abs(v).toLocaleString('en-US');
const note = !sd
? `${L.score >= 0 ? `Up ${n(L.score)}.` : `${who} up ${n(L.score)}.`} Now you chase. Door to door.`
: tot > 0 ? `Only ${n(tot)} in it. Too close to call. ${who} leads, you chase.`
: tot < 0 ? `Only ${n(tot)} in it. Too close to call. You lead.`
: `Dead level. Too close to call. ${who} leads, you chase.`;
this.el.innerHTML = `<div class="sheet panel duelleg fp${V ? ` rv ${L.score >= 0 ? 'won' : 'lost'}` : ''}"${V && D.foe ? ` style="--foe:${foeById(D.foe).c1}"` : ''}>${V && rows ? `<div class="kicker">${rivalTag(D.who, 38)}${esc(this.g.course.name)}</div>${ART.title(sd ? 'ONE MORE TIME' : L.score >= 0 ? 'LEG WON' : 'LEG LOST', '', L.score >= 0 && !sd ? 'gold' : 'chrome')}` : `<div class="kicker">${esc(this.g.course.name)} &middot; DOWNHILL DUEL &middot; LEG ${duel.legNo}</div>${ART.title(sd ? 'ONE MORE TIME' : 'LEG 1')}`}
      <div class="pbody">${rows ? PZ.barsHtml(D, rows) : `<div class="stats">${this.legRows(L, D.who)}</div>`}
      <p class="note">${rows ? (sd ? 'Too close to call.' : 'Door to door.') : note}</p></div>
      <div class="pfoot"><button class="btn primary" data-act="duel-next">${!sd ? 'Leg 2: chase' : lead ? 'One more time: lead' : 'One more time: chase'}</button>${duel.slips ? this.quitHold(duel) : '<button class="btn" data-act="quit" data-back>Give up</button>'}</div></div>`;
if (duel.slips) this.bindQuit();
if (rows) PZ.runBars(this, this.el, 250);
}
quitHold() { return `<button class="btn hold" data-hold="quit" aria-label="${HWORD(this.g, 'Hold to give up the car', 'Give up the car')}">${HBAR()}<span>${HWORD(this.g, 'Hold to give up', 'Give up')}</span><small>${esc(carById(this.g.progress.car).name)} goes</small></button>`; }
bindQuit() { this.slips.bindHold('quit', () => { const g = this.g; this.duel.cancel(); g.hud.show(false); g.state = 'title'; this.slips.lose('quit', () => g.toTitle()); }); }
duelResult(r) {
if ((sweep('duelbars') || sweep('takekeys')) && !PZ && PZ !== 0) { prizes().then(() => this.duelResult(r)); return; }
const rows = sweep('duelbars') && PZ ? PZ.rowsOf(r.legs, r.verdict) : null, keys = sweep('takekeys') && PZ && r.verdict.won && r.slips && r.slips.car && G.ownsCar(this.g.progress, r.slips.car) ? r.slips.car : null;
const V = sweep('verdict'), F = sweep('fewnumbers'), wreck = sweep('wreck') && G.condition(this.g.progress) < 50;
this.clear(); this.hold(900); this.name = 'duel-result'; this.el.classList.add('dim'); if (V) this.el.classList.add('aside');
const v = r.verdict, won = v.won, D = r.cfg, foe = D.foe && foeById(D.foe), most = (k) => Math.max(0, ...r.legs.map(k)), sum = (k) => r.legs.reduce((a, L) => a + (k(L) || 0), 0);
const sdL = r.legs[2], how = v.chased ? (won ? `Got by ${esc(D.who)} and stayed there. Five seconds of it.` : `${esc(D.who)} got by and stayed there. Five seconds of it.`) : v.outright ? (won ? `You got ${RULES.clear.m} m clear. Won outright, no contest.` : `${esc(D.who)} got ${RULES.clear.m} m clear. Gone.`) : sdL ? `Too close to call, so ONE MORE TIME. It went ${sdL.score >= 0 ? 'your way' : `${esc(D.who)}'s way`} by ${Math.abs(sdL.score).toLocaleString('en-US')}.` : `Two legs, ${v.total >= 0 ? '+' : '−'}${Math.abs(v.total).toLocaleString('en-US')} overall.`;
this.el.innerHTML = `<div class="degflash"></div><div class="results panel duelres fp${V ? ' rv' : ''} ${won ? 'won' : 'lost'}"${foe ? ` style="--foe:${foe.c1}"` : ''}><div class="pbody"><div>
        <div class="kicker">${rivalTag(D.who, 38)}${esc(this.g.course.name)}${rows ? '' : ` &middot; V ${esc(D.who)}`}</div>
        ${ART.title(won ? 'DUEL WON' : 'DUEL LOST', 'rtitle', won ? 'gold' : 'chrome')}
        ${rows ? '' : `<p class="blurb">${how} Your record here: ${r.record.won}-${r.record.lost}.</p>`}
        ${stampsHtml([won && 'duel-won', won && r.slips && r.slips.car && (r.slips.champ ? 'champion' : 'slips')].filter(Boolean))}
        ${r.slips && r.slips.car ? `<div class="slipres ${won ? 'won' : 'lost'}">${ART.carSide(BODIES[bodyOf(r.slips.car)], won ? carById(r.slips.car).paint : r.slips.look.paint, 'carside', 'res' + r.slips.car)}<div>${ART.title(carById(r.slips.car).name, 'slcn', won ? 'gold2' : 'grey')}<span class="num">${won ? '+' : '−'}${fmt(won ? S.prizeValue(r.slips.foe) : r.slips.value)}</span></div></div>` : ''}
        ${rows ? PZ.barsHtml(D, rows, r.record) : r.legs.map((L, i) => `<div class="kicker" style="margin-top:0.6rem">${i === 2 ? 'ONE MORE TIME' : 'LEG ' + (i + 1)} &middot; ${L.playerLeads ? 'YOU LED' : 'YOU CHASED'}${L.outright ? ' &middot; OUTRIGHT' : ''}</div><div class="stats">${this.legRows(L, D.who)}</div>`).join('')}
      </div><div>
        ${r.xp ? xpBlock(r.xp) : ''}${this.g.ach.rowHtml()}
        ${F ? this.payHtml(r.pay.lines, [most((L) => L.best || 0) && ['Furthest ahead', most((L) => L.best || 0) + ' m'], most((L) => -(L.worst || 0)) && ['Furthest behind', most((L) => -(L.worst || 0)) + ' m'], sum((L) => L.contacts) && ['Your contact', sum((L) => L.contacts)]], G.condition(this.g.progress) < 100, wreck) : `<div class="kicker">PAYOUT</div>
        <div class="stats pay">${r.pay.lines.map(([l, x]) => `<span>${esc(l)}</span><span>+${x.toLocaleString('en-US')}</span>`).join('')}<span><b>Total</b></span><span class="total num">+${r.pay.total.toLocaleString('en-US')}</span></div>
        <div class="stats" style="margin-top:0.6rem"><span>Credits</span><span class="num" style="color:var(--gold)">${this.g.progress.credits.toLocaleString('en-US')}</span><span>Condition</span><span>${G.condition(this.g.progress)}%</span></div>`}
      </div></div>
      <div class="pfoot">${G.needsPick(this.g.progress) ? '<button class="btn primary" data-act="drive">Pick your ride</button>' : `${keys ? `<button class="btn primary keysbtn" data-act="keys" data-car="${keys}">${PZ.KEY(30)}Take the keys</button>` : ''}<button class="btn${keys ? '' : ' primary'}" data-act="duel">${!won && r.slips ? SLIP(16) + ' ' : ''}Rematch</button>`}${wreck && !keys ? this.garageBtn() : ''}<button class="btn" data-act="back" data-to="courses" data-back>Courses</button>${wreck || keys ? '' : this.garageBtn()}${this.menuBtn()}</div></div>`;
let paid = null; const flash = this.el.querySelector('.degflash'); if (sweep('steady') && !still()) this.resEnd = () => { if (this.barsEnd) this.barsEnd(); if (paid) paid(); this.countEnd(r.xp); };
const at = rows ? Math.max(still() ? 0 : 450, PZ.barsTime(rows, 350)) : 450; if (rows) { this.el.querySelector('.duelres').classList.add('told'); PZ.runBars(this, this.el, 350, () => { const e = this.el.querySelector('.duelres.told'); if (e) e.classList.add('tell'); }); }
const go = () => { if (this.name !== 'duel-result') return; if (won) { flash.classList.add('go'); this.g.sound.ui('degenerate'); } else this.g.sound.ui('wipe'); };
const id = setTimeout(go, still() ? 0 : at); (this.resTs ||= []).push(id);
slamStamps(this, this.el, at);
this.g.ach.fillRow(this.el, still() ? 0 : at + 1050);
this.unsaved(F ? '.rpay' : '.stats.pay'); if (F) paid = this.payUp(r.pay.total, r.cr0, at + 250);
if (r.xp) { this.share.prepare(this.g.progress); this.xpThen(r.xp, at + 380 * this.el.querySelectorAll('.stamps .stamp').length + 250); }
}
payUp(total, had, at, ms = 800) {
const p = this.g.progress, name = this.name, a = this.el.querySelector('#r-pay'), w = this.el.querySelector('.rcred b'), n = this.g.ach.now.length, more = had == null ? 0 : p.credits - had - total; let over = false;
const end = () => { over = true; this.purse = null; for (const e of this.el.querySelectorAll('.rfly')) e.remove(); w.textContent = fmt(p.credits); a.textContent = '+' + fmt(total); };
if (still()) { end(); return end; }
if (sweep('payout') && had != null) { this.purse = had; w.style.minWidth = w.offsetWidth + 'px'; w.textContent = fmt(had); }
const t0 = performance.now() + at, tick = (now) => {
if (over || this.name !== name || !a.isConnected) return;
const k = Math.max(0, Math.min(1, (now - t0) / ms)); a.textContent = '+' + fmt(total * (1 - Math.pow(1 - k, 3)));
if (k < 1) { requestAnimationFrame(tick); return; } if (this.purse == null) return;
this.pour(a, w, total); if (more > 0) { const id = setTimeout(() => { if (this.name === name && this.purse != null) this.pour(this.el.querySelector('.achchip.pay') || a, w, more); }, Math.max(850, 300 + 420 * (Math.min(3, n) + (n > 3 ? 1 : 0)))); (this.resTs ||= []).push(id); }
};
requestAnimationFrame(tick); return end;
}
garage() {
const again = this.name === 'garage' || this.name === 'tuning'; this.clear(ROOMS.includes(this.name)); this.name = 'garage';
const g = this.g, p = g.progress, tab = this.garageTab;
this.view = p.car; this.listKey = tab;
if (tab !== 'perf') this.preview = null;
if (tab !== 'looks') this.wear = null;
const car = carById(p.car), st = G.carState(p), cond = G.condition(p);
g.stageCar(p.car, this.wear);
let list = '';
if (tab === 'perf') {
const rc = G.repairCost(p), pc = G.patchCost(p);
const fx = this.fxFor(p), BB = sweep('bestbuy'), old = this.ord, ord = BB ? this.partOrder(p, again) : { list: CATEGORIES };
if (BB && ord !== old && this.listTops) this.listTops.perf = 0;
list += `<div class="repair">${ART.conditionCar(st.damage, 44, 80)}<div><b class="${cond < 100 ? 'hurt' : ''}">Condition ${cond}%</b>
        ${cond < 100 ? `<div class="rb"><button class="btn small cyan" data-act="repair" data-patch="0" ${p.credits < rc ? 'disabled' : ''}>Full repair ${fmt(rc)}</button><button class="btn small" data-act="repair" data-patch="1" ${p.credits < pc ? 'disabled' : ''}>Patch up ${fmt(pc)}</button></div>` : ''}</div></div>`;
const held = [], done = [];
for (const c of ord.list) {
const max = G.maxLevel(p.car, c.id); if (!max) continue;
const lv = st.levels[c.id], nxt = G.nextLevel(p, c.id), price = nxt ? G.levelPrice(p.car, c.id, nxt) : 0;
const named = (L) => (L && c.id === 'induction' ? Object.assign({}, L, { name: car.induction.name, blurb: car.induction.kind === 'super' ? 'A supercharger. 25% more power the moment you floor it, no waiting for boost.' : L.blurb }) : L);
const lvl = named(nxt ? c.levels[nxt - 1] : null), have = named(c.levels[Math.min(lv, max) - 1]);
const pips = Array.from({ length: max }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('');
const lock = nxt && G.partLocked(p, c.id, nxt);
if (lock && !(BB && !ord.held.has(c.id))) { const n = G.partLevel(c.id, nxt), nm = esc(lvl.name); held.push({ n, html: `<div class="part mini ${this.preview === c.id ? 'on' : ''}" data-act="part" data-cat="${c.id}" title="${esc(lvl.blurb)}" role="button" aria-label="${nm}, level ${n}">${ART.partArt(c.id === 'induction' && car.induction.kind === 'super' ? 'super' : c.art)}<b>${nm}</b><span class="btn small lockchip">${levelLock(n)}</span></div>` }); continue; }
if (BB && !nxt && ord.maxed.has(c.id)) { done.push(`<div class="part mini done ${this.preview === c.id ? 'on' : ''}" data-was="${c.id}" title="${esc(have.name)}">${ART.partArt(c.id === 'induction' && car.induction.kind === 'super' ? 'super' : c.art)}<b>${esc(have.name)}</b><span class="maxed">MAXED</span></div>`); continue; }
list += `<div class="part ${c.band === 'big' ? 'big' : ''} ${nxt ? 'tappable' : ''} ${this.preview === c.id ? 'on' : ''}" ${nxt ? `data-act="part" data-cat="${c.id}"` : `data-was="${c.id}"`} title="${esc(lvl ? lvl.blurb : have.blurb)}">${ART.partArt(c.id === 'induction' && car.induction.kind === 'super' ? 'super' : c.art)}
          <div><h3>${esc(lvl ? lvl.name : have.name)}</h3>${nxt ? `<p class="pfx" data-fx="${c.id}">${fx.has(c.id) ? fx.get(c.id) : ''}</p>` : ''}<div class="pips">${pips}</div></div>
          <div class="price">${lvl ? (lock ? `<span class="num">${fmt(price)}</span><br><span class="btn small lockchip">${levelLock(G.partLevel(c.id, nxt))}</span>` : `<span class="num">${fmt(price)}</span><br><button class="btn small ${p.credits >= price && !BB ? 'primary' : ''}" data-act="buy" data-cat="${c.id}" ${p.credits < price ? 'disabled' : ''}>${p.credits >= price ? 'Fit' : '−' + fmt(price - p.credits)}</button>`) : '<span class="maxed">MAXED</span>'}</div></div>`;
}
if (held.length) list += `<div class="plocks">${held.sort((a, b) => a.n - b.n).map((h) => h.html).join('')}</div>`;
if (done.length) list += `<div class="plocks">${done.join('')}</div>`;
} else {
for (const c of COSMETICS) {
const opts = c.options.slice(0, carById(p.car).levels[c.id] || c.options.length);
const tid = this.wear && this.wear[c.id], tr = tid && opts.find((o) => o.id === tid), tp = tr ? G.cosmeticPrice(p.car, c.id, tid) : 0, shown = tr || opts.find((o) => o.id === st.pick[c.id]);
list += `<div class="part look">${ART.partArt(c.art)}<div><h3>${esc(c.name)}${shown ? ` <small>${esc(shown.name)}</small>` : ''}</h3><div class="swatches">${opts.map((o) => {
const owned = st.owned[c.id].includes(o.id), on = st.pick[c.id] === o.id, price = G.cosmeticPrice(p.car, c.id, o.id);
const bg = c.id === 'paint' ? (o.value || car.paint) : c.id === 'smoke' ? o.value : c.id === 'glow' ? (o.value || '#222') : '#1a1030';
const art = this.sr && this.sr.on.looks && this.sr.swatch(c, o, car, G.looksOf(p, p.car, this.wear).paint);
const label = art || (c.id === 'rims' ? o.name.split(' ')[0] : '');
return `<button class="sw ${on ? 'on' : ''} ${tid === o.id ? 'try' : ''}" style="background:${art ? '#160b2b' : bg}" title="${esc(o.name)}" aria-label="${esc(o.name)}" data-act="cos" data-cos="${c.id}" data-opt="${o.id}">${label}${owned ? '' : `<span class="tag">${fmt(price)}</span>`}</button>`;
}).join('')}</div></div><div class="price">${tr ? `<span class="num">${fmt(tp)}</span><br><button class="btn small ${p.credits >= tp ? 'primary' : ''}" data-act="buycos" data-cos="${c.id}" data-opt="${tid}" ${p.credits < tp ? 'disabled' : ''}>${p.credits >= tp ? 'Buy' : '−' + fmt(tp - p.credits)}</button>` : ''}</div></div>`;
}
}
const SR = this.sr, pics = SR && SR.on.cars;
const now = G.bars(p, p.car), next = this.preview && G.nextLevel(p, this.preview) ? G.bars(p, p.car, { cat: this.preview }) : null;
const chips = `<span class="chip">${esc(car.engine.toUpperCase())}</span><span class="chip">CONDITION ${cond}%</span><span class="chip">RATING ${G.rating(p)}</span>`;
const cars = p.garage.length < 2 ? '' : CARS.concat(PRIZES).filter((c) => G.ownsCar(p, c.id)).map((c) => `<button class="gcar ${c.id === p.car ? 'cur' : ''} ${c.prize ? 'one' : ''}" data-act="drivecar" data-car="${c.id}" aria-label="${esc(c.name)}" title="${esc(c.name)}">${pics ? SR.pic(c.id, G.looksOf(p, c.id).paint) : ART.carSide(BODIES[bodyOf(c.id)] || BODIES.kestrel, G.looksOf(p, c.id).paint, 'carside', 'g-' + c.id)}</button>`).join('');
this.room('garage', car, chips, barsHtml(now, next, 'gbars'), `${this.roomWays()}<div class="gcars">${cars}</div><button class="btn cyan tunebtn" data-act="tuning">${TUNE_ICON}<span>Tuning</span></button>`,
`${ART.title('GARAGE')}${levelRow(p, { hex: 26 })}${this.creditsHtml()}`,
`<div class="tabs"><button class="tab ${tab === 'perf' ? 'on' : ''}" data-act="tab" data-tab="perf">Performance</button><button class="tab ${tab === 'looks' ? 'on' : ''}" data-act="tab" data-tab="looks">Looks</button></div>`, list, again);
const strip = this.el.querySelector('.gcars'), cur = strip.querySelector('.cur');
if (cur) strip.scrollLeft = cur.offsetLeft - strip.offsetLeft - (strip.clientWidth - cur.offsetWidth) / 2;
if (tab === 'perf') { this.rowsHold(); this.partFx(p); this.bestTag(p); } else this.ord = null;
if (g.gfx) g.gfx.look(tab === 'perf' ? this.preview : SR && SR.on.looks && this.lookAt === 'rims' ? 'tires' : null);
this.unsaved();
}
partOrder(p, keep) {
if (keep && this.ord && this.ord.car === p.car) return this.ord;
this.bestSaw = null;
const maxed = new Set(), held = new Set(), at = new Map(), B = this.bestOf(p);
for (const c of CATEGORIES) { const n = G.nextLevel(p, c.id), price = n ? G.levelPrice(p.car, c.id, n) : 0; if (!n) maxed.add(c.id); else if (G.partLocked(p, c.id, n)) held.add(c.id); at.set(c.id, B && B.cat === c.id ? -1 : n ? (p.credits >= price ? 0 : 1e7) + price : 1e8); }
return (this.ord = { car: p.car, maxed, held, list: [...CATEGORIES].sort((a, b) => at.get(a.id) - at.get(b.id)) });
}
rowsHold(read) {
if (!this.ord) return; const O = this.ord, rows = this.el.querySelectorAll('.glist > .part:not(.mini)'), w = innerWidth + 'x' + innerHeight;
if (read) { O.hands = false; O.paidT = performance.now(); O.w = w; O.h = new Map([...rows].map((r) => [r.dataset.cat || r.dataset.was, parseFloat(getComputedStyle(r).height)])); }
else if (O.h && O.w === w) for (const r of rows) { const h = O.h.get(r.dataset.cat || r.dataset.was); if (h) r.style.minHeight = h + 'px'; }
}
bestOf(p) {
const gain = this.fxFor(p) && this.fx.gain, open = [];
for (const c of CATEGORIES) { const n = G.nextLevel(p, c.id); if (n && !G.partLocked(p, c.id, n)) open.push({ cat: c.id, price: G.levelPrice(p.car, c.id, n), v: gain.get(c.id) }); }
const can = open.filter((o) => o.price <= p.credits);
if (!can.length) { const o = open.sort((a, b) => a.price - b.price)[0]; return o ? Object.assign(o, { kind: 'near' }) : null; }
if (can.some((o) => o.v === undefined)) return null;
const o = can.filter((x) => x.v > 0).sort((a, b) => b.v / b.price - a.v / a.price)[0]; return o ? Object.assign(o, { kind: 'best' }) : null;
}
bestTag(p) {
if (!sweep('bestbuy') || this.el.querySelector('.besttag')) return;
const B = this.bestOf(p), b = B && this.el.querySelector(`[data-act="buy"][data-cat="${B.cat}"]`); if (!b) return;
const r = b.closest('.part'); r.classList.add(B.kind); r.insertAdjacentHTML('beforeend', `<span class="besttag">${B.kind === 'best' ? 'Best buy' : 'Next up'}</span>`);
if (B.kind === 'best') b.classList.add('primary'); else b.style.setProperty('--f', (p.credits / B.price * 100).toFixed(1) + '%');
this.bestSeen(r, B.cat);
}
bestSeen(r, cat) {
const O = this.ord, L = this.el.querySelector('.glist'), T = performance.now(), lit = L.querySelector('.nsel'), calm = still(); if (!O || O.hands || this.bestSaw === cat + O.paidT) return;
const first = L.querySelector('.part:not(.mini)');
if (!O.paidT) {
if (this.preview || r === first || r.matches('.mini') || (lit && !first.contains(lit))) return;
const up = [...L.querySelectorAll('.part:not(.mini)')], at = up.map((e) => e.offsetTop); up.length = up.indexOf(r) + 1; first.before(r); O.list = [...O.list].sort((a, b) => (b.id === cat) - (a.id === cat)); L.scrollTop = 0; this.slideT = T + 420;
if (!calm) up.forEach((e, i) => { const y = at[i] - e.offsetTop; if (y) e.animate([{ transform: `translateY(${y}px)`, zIndex: e === r ? 2 : 1 }, { transform: 'none', zIndex: e === r ? 2 : 1 }], { duration: 300, easing: 'cubic-bezier(.2,.8,.3,1)' }); });
return;
}
if (lit) return; this.bestSaw = cat + O.paidT;
setTimeout(() => {
const a = L.getBoundingClientRect(), b = r.getBoundingClientRect(), t = performance.now(); if (!r.isConnected || O.hands || this.ord !== O || (b.top >= a.top + 6 && b.bottom <= a.bottom)) return;
const from = L.scrollTop, by = b.top < a.top + 6 ? b.top - a.top - 14 : b.bottom - a.bottom + 8, step = () => { const k = calm ? 1 : Math.min(1, (performance.now() - t) / 320); if (O.hands && k < 1) return; L.scrollTop = from + by * (1 - (1 - k) ** 3); if (k < 1 && L.isConnected) requestAnimationFrame(step); }; this.slideT = t + 480; step();
}, Math.max(0, O.paidT + 1650 - T));
}
fxFor(p) {
const st = G.carState(p), key = JSON.stringify([p.car, st.levels, st.damage, st.setup]);
if (sweep('bestbuy')) { const M = (this.fxs ||= new Map()); if (!M.has(key)) { if (M.size > 30) M.delete(M.keys().next().value); M.set(key, { key, chips: new Map(), gain: new Map() }); } this.fx = M.get(key); }
if (!this.fx || this.fx.key !== key) this.fx = { key, chips: new Map(), gain: new Map() };
return this.fx.chips;
}
partFx(p) {
const token = (this.fxTok = (this.fxTok || 0) + 1), memo = this.fxFor(p);
const todo = [...this.el.querySelectorAll('.pfx[data-fx]')].filter((e) => !memo.has(e.dataset.fx));
if (!todo.length) return;
if (!this.fxIn) { this.fxIn = true; for (const t of ['pointerdown', 'touchstart', 'keydown']) addEventListener(t, () => { this.inputAt = performance.now(); }, { capture: true, passive: true }); }
this.inputAt = performance.now();
const quiet = () => performance.now() - (this.inputAt || 0) > 600;
const chip = (now, next) => BARS.map(({ id, name }) => ({ name, n: Math.round(next[id] - now[id]) })).filter((x) => x.n).sort((a, b) => Math.abs(b.n) - Math.abs(a.n)).slice(0, 2)
.map((x) => `<b class="fx ${x.n > 0 ? 'up' : 'down'}">${x.n > 0 ? '+' : '−'}${Math.abs(x.n)}<small>${x.name}</small></b>`).join('');
const step = () => {
if (token !== this.fxTok || this.name !== 'garage') return;
if (quiet()) {
const el = todo.shift(), cat = el.dataset.fx;
if (!memo.has(cat)) { const a = G.bars(p, p.car), b = G.bars(p, p.car, { cat }); memo.set(cat, chip(a, b)); this.fx.gain.set(cat, BARS.reduce((n, { id }) => n + (b[id] - a[id]) * (id === 'hnd' ? 2 : 1), 0)); }
if (el.isConnected) { el.innerHTML = memo.get(cat); this.bestTag(p); }
}
if (todo.length) setTimeout(step, quiet() ? 40 : 200);
};
setTimeout(step, 650);
}
showroom() { return (this.srP ||= import('./showroom.js?v=1.5.4').then((M) => { this.sr = M.make(this); if (ROOMS.includes(this.name) && !this.busy) this[this.name](); }).catch(() => { this.srP = null; })); }
room(kind, car, chips, bars, foot, head, under, list, again) {
const lv = G.levelOf(this.g.progress), wing = sweep('headfit') && lv >= 40 ? ` style="--wing:${Math.round(10 + Math.min(6, (lv - 40) / 10))}px"` : '';
this.el.innerHTML = `<div class="garage${again ? ' again' : ''}" data-room="${kind}">
      <div class="gstage">
        <div class="ginfo"><div class="gname">${ART.title(car.name, 'carname')}${CB.badge(car.type, 26)}</div><div class="chips">${chips}</div>
          ${bars}</div>
        <div class="gfoot">${foot}</div>
      </div>
      <div class="gpanel panel">
        <div class="ghead"${wing}>${head}</div>
        ${under}
        <div class="glist">${list}</div>
      </div></div>`;
if (again && this.listTops && this.listTops[this.listKey] != null) { const L = this.el.querySelector('.glist'); if (L) L.scrollTop = this.listTops[this.listKey]; }
if (this.sr) this.sr.fill(); else if (SHOW) this.showroom();
AX.speak(this, carName);
}
garageBtn() {
const p = this.g.progress, cond = G.condition(p); if (!sweep('wreck') || cond >= 50 || G.needsPick(p)) return '<button class="btn" data-act="garage">Garage</button>';
const rc = G.repairCost(p), pc = G.patchCost(p), full = p.credits >= rc, can = full || p.credits >= pc;
return `<button class="btn fixbtn ${cond < 25 ? 'low' : ''}" data-act="${can ? 'fixup' : 'garage'}" data-patch="${full ? 0 : 1}">${ART.conditionCar(G.carState(p).damage, 17, 31)}<b class="num">${cond}%</b><span>${full ? 'Repair' : can ? 'Patch up' : 'Garage'}</span>${can ? `<span class="fxp">${COIN}<i class="num">${fmt(full ? rc : pc)}</i></span>` : ''}</button>`;
}
pour(from, to, n) {
const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), o = this.el.getBoundingClientRect(), K = 7, x = a.left + a.width / 2 - o.left, y = a.top + a.height / 2 - o.top, dx = b.left + b.width / 2 - o.left - x, dy = b.top + b.height / 2 - o.top - y, up = Math.min(-26, -0.3 * Math.abs(dx));
if (!a.width || !b.width) { this.purse += n; to.textContent = fmt(this.purse); return; }
const end = this.purse + n; this.g.sound.ui('tally', 1);
for (let i = 0; i < K; i++) {
this.el.insertAdjacentHTML('beforeend', `<span class="rfly" style="left:${x}px;top:${y}px">${COIN}</span>`); const e = this.el.lastElementChild, s = (i % 3 - 1) * 9;
e.animate([{ transform: `translate(${s}px, 0) scale(0.5)`, opacity: 0 }, { transform: `translate(${dx * 0.4 + s}px, ${dy * 0.4 + up - 4 * (i % 2)}px) scale(1.15)`, opacity: 1, offset: 0.45 }, { transform: `translate(${dx}px, ${dy}px) scale(0.7)`, opacity: 1 }], { duration: 430, delay: i * 55, easing: 'ease-in-out', fill: 'both' });
const id = setTimeout(() => { e.remove(); if (this.purse == null || !to.isConnected) return; this.purse = i === K - 1 ? end : this.purse + Math.round(n / K); to.textContent = fmt(this.purse); to.classList.remove('got'); void to.offsetWidth; to.classList.add('got'); }, 430 + i * 55); (this.resTs ||= []).push(id);
}
}
fixed() {
this.skipCount(); this.purse = null; const p = this.g.progress, q = (s) => this.el.querySelector(s), b = q('.fixbtn'), w = q('.rcred b'), c = q('.rcond');
if (w) w.textContent = fmt(p.credits); if (c) { c.classList.toggle('hit', G.condition(p) < 100); c.hidden = G.condition(p) < 50; c.querySelector('b').textContent = G.condition(p) + '%'; const v = c.querySelector('svg'); v.outerHTML = ART.conditionCar(G.carState(p).damage, v.getAttribute('width'), v.getAttribute('height')); const s = c.querySelector('small'); if (s) s.remove(); }
if (b) { b.insertAdjacentHTML('afterend', this.garageBtn()); const n = b.nextElementSibling; b.remove(); n.classList.add('fresh'); }
}
skipCount() {
const f = this.resEnd; if (!f || performance.now() - this.shownAt < 600) return false;
this.resEnd = null; this.counted = true; for (const id of this.resTs || []) clearTimeout(id); this.resTs = []; f(); return true;
}
countEnd(X) {
const box = this.el.querySelector('.xpbox'); for (const s of this.el.querySelectorAll('.stamps .stamp, .achchip')) s.classList.add(s.matches('.stamp') ? 'slam' : 'in');
if (X && box) { if (!box.toEnd) reveal(this, this.el, X, 0); box.toEnd(); this.openedMoments(X); }
}
menuBtn() { return `<button class="icon-btn homebtn" data-act="title" aria-label="Menu" title="Menu">${HOME}</button>`; }
creditsHtml() { return `<div class="credits num">${fmt(this.g.progress.credits)}<small>CREDITS</small></div>`; }
roomWays() { return '<button class="btn" data-act="worlds" data-back>World</button><button class="btn primary" data-act="goracing">Go racing</button>'; }
zone() { const c = this.lastCourse(); return this.region || (c ? c.region : REGIONS[0].id); }
toMiddle(sel) { const L = this.el.querySelector('.glist'), r = L && L.querySelector(sel); if (!r) return; const a = L.getBoundingClientRect(), b = r.getBoundingClientRect(); L.scrollTop += (b.top + b.bottom - a.top - a.bottom) / 2; }
showPart(cat) { this.toMiddle(`.part[data-cat="${cat}"]`); }
shop() {
const again = this.name === 'shop'; this.clear(ROOMS.includes(this.name)); this.name = 'shop'; this.listKey = 'shop';
const g = this.g, p = g.progress, jump = !again && !!this.view;
if (!CARS.concat(PRIZES).some((c) => c.id === this.view)) this.view = p.car;
const vid = this.view, car = carById(vid), own = G.ownsCar(p, vid);
g.stageCar(vid);
let list = '';
for (const k of CLASSES) {
list += `<div class="clshead">${CB.badge(k.id, 22)}</div>`;
for (const c of CARS.filter((x) => x.type === k.id).concat(PRIZES.filter((x) => x.type === k.id && G.ownsCar(p, x.id)))) {
const mine = G.ownsCar(p, c.id), cur = p.car === c.id, r0 = c.rating[0], r1 = c.rating[1], gated = G.carLocked(p, c.id), ask = this.sellAsk === c.id, SR = this.sr;
const pic = SR && SR.on.cars ? SR.pic(c.id, mine ? G.looksOf(p, c.id).paint : c.paint, gated ? G.carLevel(c.id) : 0) : gated ? carBadge(c.id, true) : ART.carSide(BODIES[bodyOf(c.id)] || BODIES.kestrel, mine ? G.looksOf(p, c.id).paint : c.paint, 'carside', c.id);
if (SR && SR.on.drive) { list += SR.card(p, c, pic, { mine, cur, gated, ask, view: vid === c.id }); continue; }
const act = mine
? `<span class="maxed">${ask && cur ? 'DRIVE ' + esc(carById(G.nextDrive(p, c.id)).name) : cur ? 'DRIVING' : 'OWNED'}</span>${G.canSell(p, c.id) && !(this.newCar === c.id && sweep('safetap')) ? `<br><button class="btn small sell ${ask ? 'primary' : ''}" data-act="sellcar" data-car="${c.id}">${ask ? 'Sure?' : 'Sell'} <b class="num">${fmt(G.saleValue(p, c.id))}</b></button>` : ''}`
: gated ? `<span class="num">${fmt(c.price)}</span><br><span class="btn small lockchip">${levelLock(G.carLevel(c.id))}</span>`
: `<span class="num">${fmt(c.price)}</span><br><button class="btn small ${p.credits >= c.price ? 'primary' : ''}" data-act="buycar" data-car="${c.id}" ${p.credits < c.price ? 'disabled' : ''}>${p.credits >= c.price ? 'Buy' : '−' + fmt(c.price - p.credits)}</button>`;
list += `<div class="carcard tappable ${cur ? 'cur' : ''} ${mine ? '' : 'locked'} ${vid === c.id ? 'view' : ''}" data-act="view" data-car="${c.id}">${pic}
            <div>${ART.title(c.name)}<div class="meta">${CB.badge(c.type, 16, gated ? 'dim' : '')}${c.prize ? `<span class="chip one">ONE OF ONE</span>` : ''}<span>${esc(c.engine.toUpperCase())} &middot; <span class="nw">RATING ${mine ? G.rating(p, c.id) : r0}</span> &middot; <span class="nw">MAX ${r1}</span></span></div>
              <div class="rbar"><i style="left:${r0}%;width:${r1 - r0}%"></i></div><span class="chip hand">${esc(c.handling || '')}</span></div>
            <div class="price">${act}</div></div>`;
}
}
const chips = `<span class="chip">${esc(car.engine.toUpperCase())}</span><span class="chip">RATING ${own ? G.rating(p, vid) : car.rating[0]}</span><span class="chip">MAX ${car.rating[1]}</span>${vid !== p.car ? `<span class="chip vs">VS ${esc(carById(p.car).name)}</span>` : ''}`;
this.room('shop', car, chips, barsHtml(G.bars(p, p.car), vid !== p.car ? G.bars(p, vid) : null, 'gbars'), `${this.roomWays()}${this.sr && this.sr.on.drive ? this.sr.sell(p, vid, this.sellAsk === vid, this.newCar === vid && sweep('safetap')) : ''}`,
`${ART.title('CAR SHOP')}${levelRow(p, { hex: 26 })}${this.creditsHtml()}`, '', list, again);
if (jump) this.toMiddle('.carcard.view');
this.unsaved();
}
tuning() {
const again = this.name === 'tuning'; this.clear(ROOMS.includes(this.name)); this.name = 'tuning'; this.listKey = 'tuning';
const g = this.g, p = g.progress, car = carById(p.car), st = G.carState(p);
this.view = p.car; this.wear = null; this.preview = null; g.stageCar(p.car);
if (!again) this.tuneBase = this.tuneMiddle();
const list = SETUP.filter((k) => k.tab === this.tuneTab).map((k) => {
const r = G.setupRange(st, p.car, k), v = st.setup[k.id] || 0, n = G.setupNeed(p.car, k);
if (!r) return `<button class="part tsl shut" data-act="togarage" data-cat="${n[0]}"><span class="tn">${esc(k.name)}</span><span class="tlock">${EM.lock(15)}${esc(category(n[0]).levels[n[1] - 1].name)}</span></button>`;
return `<div class="part tsl"><span class="tn">${esc(k.name)}</span><span class="tr"><input type="range" min="${-r}" max="${r}" step="0.1" value="${v}" data-setup="${k.id}" aria-label="${esc(k.name)}"><small><span>${esc(k.lo)}</span><span>${esc(k.hi)}</span></small></span><button class="tv num ${v ? 'set' : ''}" data-act="setup-zero" data-id="${k.id}" aria-label="Reset">${ZERO_ICON}<b>${setupFig(v)}</b></button></div>`;
}).join('');
const chips = `<span class="chip">${esc(car.engine.toUpperCase())}</span><span class="chip">RATING ${G.rating(p)}</span>`;
this.room('tuning', car, chips, this.tuneBars(), `<button class="btn back" data-act="togarage" data-back>Back</button>${this.sr && this.sr.on.tune ? this.sr.foot() : `<div class="treads">${this.readsHtml()}</div>`}`,
`${ART.title('TUNING')}<button class="btn small" data-act="setup-reset">Reset all</button>`,
`<div class="tabs ttabs">${SETUP_TABS.map((t) => `<button class="tab ${t.id === this.tuneTab ? 'on' : ''} ${SETUP.some((k) => k.tab === t.id && st.setup[k.id] && G.setupRange(st, p.car, k)) ? 'set' : ''}" data-act="ttab" data-tab="${t.id}">${esc(t.name)}</button>`).join('')}</div>`, list, false);
this.tuneReads();
}
tuneMiddle() {
const p = this.g.progress, q = Object.assign({}, p, { cars: Object.assign({}, p.cars, { [p.car]: Object.assign({}, G.carState(p), { setup: {} }) }) });
return { bars: G.bars(q, p.car), T: G.tuneFor(q, p.car), reads: {} };
}
tuneBars() { const st = G.carState(this.g.progress), on = SETUP.some((k) => st.setup[k.id]); return barsHtml(this.tuneBase.bars, on ? G.bars(this.g.progress) : null, 'gbars'); }
tuneSlid(input) {
const b = input.closest('.tsl').querySelector('.tv'), v = Number(input.value);
b.classList.toggle('set', !!v); b.querySelector('b').textContent = setupFig(v);
const tab = this.el.querySelector('.ttabs .on'), st = G.carState(this.g.progress); if (tab) tab.classList.toggle('set', SETUP.some((k) => k.tab === this.tuneTab && st.setup[k.id]));
this.tuneReads(true);
}
readsHtml() {
const now = this.reads || {}, base = this.tuneBase.reads;
return TF.readsFor(this.tuneTab).map((f) => {
const v = AX.figOf(f, now[f.id]), b = AX.figOf(f, base[f.id]), d = v != null && b != null ? Number(v.toFixed(f.dp)) - Number(b.toFixed(f.dp)) : 0, cls = Math.abs(d) < 1e-9 ? '' : d * f.good > 0 ? 'up' : 'down';
return `<span class="tread ${cls}" data-f="${f.id}"><i>${AX.nameOf(f)}</i><b class="num">${v == null ? '&ndash;' : v.toFixed(f.dp)}</b><small class="num">${cls ? (d > 0 ? '+' : '\u2212') + Math.abs(d).toFixed(f.dp) : AX.unitOf(f)}</small></span>`;
}).join('');
}
tuneReads(bars = false) {
if (this.sr && this.sr.on.tune) { this.sr.reads(bars); return; }
const token = (this.tuneTok = (this.tuneTok || 0) + 1), T = G.tuneFor(this.g.progress), base = this.tuneBase, jobs = [];
if (bars) jobs.push(() => { const el = this.el.querySelector('.gbars'); if (el) el.outerHTML = this.tuneBars(); });
else this.reads = {};
const work = (f, tune, put) => (f.steps ? f.steps(tune) : [() => f.of(tune)]).forEach((run, i, all) => jobs.push(() => { const v = run(); if (i === all.length - 1) put(v); }));
for (const f of TF.readsFor(this.tuneTab)) { if (base.reads[f.id] == null) work(f, base.T, (v) => { base.reads[f.id] = v; }); work(f, T, (v) => { (this.reads ||= {})[f.id] = v; }); }
const step = () => {
if (token !== this.tuneTok || this.name !== 'tuning') return;
const t0 = performance.now(); while (jobs.length && performance.now() - t0 < 5) jobs.shift()();
const el = this.el.querySelector('.treads'); if (el) el.innerHTML = this.readsHtml();
if (jobs.length) requestAnimationFrame(step);
};
requestAnimationFrame(step);
}
openPick(next) {
const go = async () => { this.pickRide(next); this.g.enterPick(); };
if (this.g.pickMeshes) { go(); return; }
return this.busyWith('pick:', () => this.g.busy('Rolling out the starters', go));
}
pickRide(next = 'courses') {
this.clear(); this.name = 'pick'; this.pickNext = next;
this.el.innerHTML = `<div class="pick"><div class="phead"><img class="pyr" src="${stamped('art/pick/pick-your-ride.svg')}" alt="PICK YOUR RIDE" draggable="false"></div>
      <div class="pcols">${STARTERS.map((c) => `<button class="pcol" data-act="pickride" data-car="${c.id}" aria-label="${esc(c.name)}"><span class="pstage"></span>
        <span class="pinfo"><span class="pname">${ART.title(c.name, 'pnt')}</span><span class="pcls">${CB.badge(c.type, 24)}${c.easy ? `<span class="peasy">${esc(c.feel.split('.')[0].toUpperCase())}</span>` : ''}</span>${barsHtml(G.bars(this.g.progress, c.id), null, 'pbars')}</span></button>`).join('')}</div>
      <button class="btn back pback" data-act="pickback" data-back>Back</button></div>`;
}
settings(from) {
const was = sweep('settabs') ? M2.settingsWas(this) : null;
this.clear(); this.name = 'settings'; this.from = from; this.el.classList.add('dim');
const g = this.g, s = this.g.settings, touch = this.g.input.touch;
const I = this.g.input, steer = sweep('tiltkeeps') && I.tiltNo && !I.tiltBound ? 'stick' : s.steer;
const seg = (key, opts) => `<div class="seg">${opts.map(([v, l]) => `<button class="${String((key === 'steer' ? steer : s[key]) ?? (key === 'ghost' ? true : '')) === String(v) ? 'on' : ''}" data-act="set" data-key="${key}" data-val="${v}">${l}</button>`).join('')}</div>`;
const P = this.g.input.press;
let ni = 0; const info = (cap, long) => { const i = ni++; return `<div class="note cap">${cap}<button class="ib" data-act="info" data-i="${i}" aria-label="More" aria-expanded="false">i</button></div><div class="note more" data-i="${i}" hidden>${long}</div>`; };
this.el.innerHTML = `<div class="sheet panel fp">${ART.title('SETTINGS')}<div class="pbody">
      ${sweepTry && Object.keys(SWEEP).length ? `<div class="opt swopt"><label>What&rsquo;s new</label><div><div class="seg">${(() => { const n = Object.keys(SWEEP).filter(sweep).length; return `<button class="${n === Object.keys(SWEEP).length ? 'on' : ''}" data-act="sweep" data-k="*" data-v="1">All new</button><button class="${n ? '' : 'on'}" data-act="sweep" data-k="*" data-v="0">All old</button>`; })()}</div><div class="swlist">${Object.entries(SWEEP).map(([k, v]) => `<button class="swrow ${sweep(k) ? 'on' : ''}" data-act="sweep" data-k="${k}" data-v="${sweep(k) ? 0 : 1}" aria-pressed="${sweep(k)}"><i></i><span>${v.t}</span></button>`).join('')}</div></div></div>` : ''}<!-- 12-22: test builds only -->
      ${activeSlot() ? `<div class="opt"><label>Name</label><div><div class="namerow"><label class="namebox small">${this.nameInput(g.progress.name || '', 'NO NAME')}</label><button class="btn small" data-act="namesave" disabled>Save</button></div><div class="nsign small" aria-hidden="true"></div><div class="nmsg" role="status" aria-live="polite"></div></div></div>` : ''}<!-- 11-28 (6): the loaded slot's name -->
      ${'' }${AX.driveRows(touch)}
      ${touch ? `<div class="opt"><label>Throttle</label><div>${seg('throttle', [['buttons', 'Gas &amp; brake'], ['slider', 'Slider'], ['pressure', 'More thumb']])}
        ${info(s.throttle === 'pressure' ? 'Press harder, more gas' : s.throttle === 'slider' ? 'Thumb up, more gas' : 'Flat out or nothing', s.throttle === 'pressure' ? 'Press harder, or mash more thumb on it, for more gas. ' + (sweep('pads') ? 'The pad fills with' : 'The gauge by the pad shows') + ' what your phone is reading. ' + (P.forceSeen ? 'This phone reads real pressure. Nice.' : P.radiusSeen ? 'This phone only reads how much thumb is down. Roll more thumb onto the pad.' : 'Nothing read yet. Give the pad a squeeze in a run.') : s.throttle === 'slider' ? 'Thumb up the bar for more gas. Let go to lift.' : 'Hold GAS. It\'s flat out or nothing.')}</div></div>
      <div class="opt"><label>Steering</label><div>${seg('steer', [['stick', 'Thumb stick'], ['tilt', 'Tilt']])}${steer === 'tilt' ? '<div class="row-btns"><button class="btn small" data-act="tilt-centre">Centre tilt here</button></div>' + info('Steer with the phone', 'Steer with the whole phone, like a wheel. It re-centres at the start of every run.') : ''}</div></div>
      ${s.throttle === 'pressure' ? `<div class="opt"><label>Pressure from</label>${seg('pressure', [['auto', 'Auto'], ['force', 'Force'], ['area', 'Contact size'], ['position', 'Thumb height']])}</div>` : ''}` : ''}
      <div class="opt"><label>Quality</label><div>${seg('quality', [['auto', 'Auto'], ['low', 'Low'], ['med', 'Medium'], ['high', 'High']].concat(touch ? [] : [['ultra', 'Ultra']]))}${info('Auto holds 60 fps', 'Auto starts High on a computer and Medium on a phone, then trims resolution, down to Low if it must, to hold 60 frames a second.' + (touch ? '' : ' Ultra is for a strong graphics card: a sharper picture, finer glow and reflections. Auto only picks it when it has measured room to spare.'))}</div></div>
      ${(() => { const v = g.reflectMode ? g.reflectMode() : 'off'; return `<div class="opt"><label>Car reflections</label><div><div class="seg">${[['off', 'Off'], ['course', 'Course'], ['live', 'Live']].map(([k, l]) => `<button class="${v === k ? 'on' : ''}" data-act="set" data-key="reflect" data-val="${k}">${l}</button>`).join('')}</div>${info('Off runs fastest', 'Live puts the street lamps sliding over the paint and glass as you go. Course paints in the view from the start line, easier on an old phone. Off is bare paint. Live by default on Medium and High, Course on Low.')}</div></div>`; })()}<!-- 11-26 -->
      ${(() => { const v = s.world === 'classic' ? 'classic' : 'full'; return `<div class="opt"><label>World detail</label><div><div class="seg">${[['classic', 'Classic'], ['full', 'Full']].map(([k, l]) => `<button class="${v === k ? 'on' : ''}" data-act="set" data-key="world" data-val="${k}">${l}</button>`).join('')}</div>${info('Full: more on the roadside', 'Full brings beat-up roads, better light, moving clouds and more junk at the roadside, some of it moving. Classic is the old look. Low quality gets a lighter Full.')}</div></div>`; })()}<!-- 11-26 (graphics uplift part 2) -->
      ${'' }${AX.pictureRows()}
      ${(() => { const P = g.pace, L = P.rates(), on = P.fps(s.rate); return L.length < 2 ? '' : `<div class="opt" data-tab="pic"><label>Frame rate</label><div><div class="seg">${L.map(([k, f]) => `<button class="${f === on ? 'on' : ''}" data-act="set" data-key="rate" data-val="${k}">${f}</button>`).join('')}</div>${info('Lower runs cool and quiet', 'How many pictures a second your graphics card draws in a race. The top one is all your screen can show. Menus always take it easy.')}</div></div>`; })()}<!-- 12-26 (ruling 87) -->
      <div class="opt"><label>Sound</label><div>${seg('sound', [[true, 'On'], [false, 'Off']])}<div class="vols">${[['master', 'Everything'], ['music', 'Music'], ['sfx', 'Car and effects']].map(([ch, n]) => `<label class="sl"><span>${n}</span><input type="range" min="0" max="1" step="0.05" value="${(s.vol && s.vol[ch] != null) ? s.vol[ch] : 0.8}" data-vol="${ch}" aria-label="${n} volume"></label>`).join('')}</div></div></div>
      ${(() => { const v = s.engineSound === 'classic' || s.engineSound === 'recorded' || s.engineSound === 'new' ? s.engineSound : 'newplus'; return `<div class="opt"><label>Engine sound</label><div><div class="seg">${[['newplus', 'New+'], ['new', 'New'], ['recorded', 'Recorded'], ['classic', 'Classic']].map(([k, l]) => `<button class="${v === k ? 'on' : ''}" data-act="set" data-key="engineSound" data-val="${k}">${l}</button>`).join('')}</div>${info('New+ is the fullest', "New+ is New with the intake and the engine's guts in it too, every tire on its own voice, and the walls, tunnels and city throwing it back. New builds each engine from its firing pulses and its pipes. Recorded is real engine and tire tape, KESTREL only. Classic is the original sound.")}</div></div>`; })()}<!-- 11-17, 11-18, 11-26 (3) (sound builder) -->
      ${'' }
      <div class="opt"><label>Tire smoke</label><div>${seg('smoke', [['full', 'Full'], ['less', 'Less'], ['min', 'Light']])}${info('Light: easier on phones', 'Less smoke is easier on an old phone. It is also less fun.')}</div></div>
      ${sweep('safecolour') ? `<div class="opt axc" data-tab="pic"><label>Colours</label><div>${seg('palette', [['neon', 'Neon'], ['safe', 'Colour-safe']])}</div></div>` : `<div class="opt"><label>Zone colours</label><div>${seg('palette', [['neon', 'Cyan and pink'], ['safe', 'Blue and amber']])}${info('Blue and amber: colour-blind safe', 'Blue and amber stay apart for the common kinds of colour blindness.')}</div></div>`}<!-- 12-25: it is no longer the zones alone -->
      ${sweep('camview') ? `<div class="opt camopt"><label>Camera</label><div><div class="seg">${[['close', 'Close'], ['chase', 'Chase'], ['far', 'Far']].map(([v, l]) => `<button class="${(s.cam || 'chase') === v ? 'on' : ''}" data-act="set" data-key="cam" data-val="${v}">${viewIcon(v)}${l}</button>`).join('')}</div>${((k) => info(k ? keyName(k) + ' swaps it as you drive' : 'How near you ride', 'How far behind the car the camera sits.' + (touch ? '' : ' Swap it any time in a race with its key (under Keys), or LB on a gamepad.')))(!touch && g.input.keysFor('view')[0])}</div></div>` : ''}<!-- 12-22 -->
      <div class="opt"><label>Ghost</label><div>${seg('ghost', [[true, 'On'], [false, 'Off']])}${info('Race your best run', 'Your best run on each course rides along, see-through. Something to beat.')}</div></div>
      ${activeSlot() ? `<div class="opt"><label>Tips</label><div><button class="btn small" data-act="tips-again" ${this.tips.fresh ? 'disabled' : ''}>${this.tips.fresh ? 'The basics come first next race' : 'Show the tips again'}</button>${info('Back to the basics', 'A tip shows while each race loads. Hit this to start over from the basics.')}</div></div>` : ''}
      <div class="opt"><label>FPS readout</label>${seg('fps', [[true, 'On'], [false, 'Off']])}</div>
      ${!touch ? `<div class="opt"><label>Keys</label><div class="keys"><div class="keymap">${ACTIONS.map(([a, n]) => `<span>${n}</span><button class="btn small" data-act="rebind" data-a="${a}">${keyName(g.input.keysFor(a)[0])}</button>`).join('')}</div><div class="note cap"><button class="btn small" data-act="keys-reset">Reset keys</button></div>${info('Arrows always drive', 'The arrows, E (nitrous), P (pause) and Shift (reset) always work too. A gamepad works too: left stick, triggers, A handbrake, B nitrous, Y reset' + (sweep('camview') ? ', LB camera.' : '.'))}</div></div>` : ''}
      ${'' }
      ${'' }${activeSlot() && from !== 'pause' ? `<div class="opt"><label>Progress</label><div>${sweep('erasehold') ? `<button class="btn small hold" data-hold="erase">${HBAR()}<span>${HWORD(g, 'Hold to erase', 'Erase progress')}</span></button>` : '<button class="btn small" data-act="reset-progress">Erase my progress</button>'}</div></div>` : ''}</div>
      <div class="pfoot"><button class="btn primary" data-act="back" data-to="${from}" data-back>Done</button></div></div>`;
AX.place(this); if (sweep('settabs')) M2.settings(this, was);
if (sweep('erasehold')) this.slips.bindHold('erase', (tapped) => {
if (!G.deleteSlot(activeSlot()) && canSave()) return;
const eat = (e) => { e.stopPropagation(); e.preventDefault(); }, up = () => setTimeout(() => { removeEventListener('click', eat, true); for (const t of ['pointerup', 'pointercancel', 'keyup']) removeEventListener(t, up, true); }, 120);
if (!tapped && !(g.nav && g.nav.holding)) { addEventListener('click', eat, true); for (const t of ['pointerup', 'pointercancel', 'keyup']) addEventListener(t, up, true); }
g.toStart(); this.slots(G.slots().some((x) => x.filled) ? 'continue' : 'new'); }, 1500);
AX.speak(this, carName, this.setKey); this.setKey = null;
if (activeSlot()) this.nameLive();
}
pause() {
if (sweep('pausecard')) {
this.clear(); this.hold(350); this.name = 'pause'; this.el.classList.add('psd'); this.g.hud.root.classList.add('held');
this.el.innerHTML = M2.pause(this, { fs: fsButton(), trophy: TROPHY, ver: testLabel() ? `<div class="pver"><span class="testbuild">${testLabel()}</span></div>` : '' });
if (this.duel.active && this.duel.slips) this.bindQuit(); if (this.g.unstick) this.g.unstick.pause(); return;
}
this.clear(); this.hold(350); this.name = 'pause'; this.el.classList.add('dim');
this.el.innerHTML = `<div class="pause panel"><div class="phead"><button class="icon-btn achbtn" data-act="ach" data-from="pause" aria-label="Achievements">${TROPHY}</button>${ART.title('PAUSED')}${fsButton()}</div>
      <div class="pbtns"><button class="btn primary" data-act="resume" data-back>Resume</button>${this.duel.active && this.duel.slips ? '' : '<button class="btn" data-act="restart">Restart</button>'}
      <button class="btn" data-act="settings" data-from="pause">Settings</button>${this.duel.active && this.duel.slips ? this.quitHold() : '<button class="btn" data-act="quit">Quit to menu</button>'}</div>
      ${testLabel() ? `<div class="pver"><span class="testbuild">${testLabel()}</span></div>` : ''}</div>`;
if (this.duel.active && this.duel.slips) this.bindQuit();
if (this.g.unstick) this.g.unstick.pause();
}
payHtml(lines, more, hit, wreck) {
const p = this.g.progress, row = ([l, v]) => `<span>${l}</span><span>${v}</span>`; more = more.filter(Boolean);
return `<div class="rpay"><button class="rpb" data-act="paylines" aria-expanded="false" aria-label="Payout">${COIN}<span class="total num" id="r-pay">0</span><svg class="rpc" viewBox="0 0 12 8" aria-hidden="true"><path d="M1.5 6.5L6 2l4.5 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          <div class="rpl"><div class="stats">${lines.map(([l, v]) => row([esc(l), '+' + fmt(v)])).join('')}</div>${more.length ? `<div class="stats">${more.map(row).join('')}</div>` : ''}</div>
        <div class="rwallet"><span class="rcred"><b class="num">${fmt(p.credits)}</b><small>CREDITS</small></span><span class="rcond ${hit ? 'hit' : ''}"${wreck ? ' hidden' : ''}>${ART.conditionCar(G.carState(p).damage, 22, 40)}<b class="num">${G.condition(p)}%</b></span></div></div>`;
}
results(r) {
this.clear(); this.hold(900); this.name = 'results'; this.el.classList.add('dim');
const g = this.g, c = g.course, p = g.progress;
const ghostSaved = r.kept ?? this.ghost.end(r);
const dmg = r.hits.map((h) => G.PART_NAMES[h.part]).filter((v, i, a) => a.indexOf(v) === i).join(', ');
const tile = (v, w, cls = '') => `<span class="rtile ${cls}"><b class="num">${v}</b><small>${w}</small></span>`;
const N = sweep('nextstar'), line = !r.top && (N || !r.stars) ? (r.stars < 3 ? c.stars[r.stars] : c.degenerate) : 0, gap = line ? Math.max(1, Math.ceil(line - r.score)) : 0, close = N && gap && gap < line * 0.1;
const V = sweep('verdict'), F = sweep('fewnumbers'), few = F && [[fmt(r.stats.bestChain), 'CHAIN', r.chain], ['&times;' + r.stats.maxMult, 'MULTI'], [r.stats.walls, 'WALLS', false, r.stats.walls ? 'bad' : ''], r.cam ? [`${Math.round(AX.spd(r.stats.camBest))}<i>${AX.kmh()}</i>`, 'CAMERA', true] : [r.time, 'LAP']];
const best1 = F ? few.findIndex((t) => t[2]) : -1, wreck = sweep('wreck') && G.condition(p) < 50; if (V) this.el.classList.add('aside');
this.el.innerHTML = `<div class="degflash"></div><div class="results panel fp${V ? ' rv v' + (r.top ? 4 : r.stars) : ''}">${V && r.top ? '<div class="rrbox"><i class="rrays"></i></div>' : ''}<div class="pbody">
      <div>
        <div class="kicker">${esc(c.name)}</div>
        ${ART.title(r.top ? 'DEGENERATE RUN' : r.stars >= 3 ? 'THREE STARS' : r.stars ? 'SENT IT' : 'FINISHED', 'rtitle', r.top || r.stars >= 3 ? 'gold' : 'chrome')}
        ${V ? '<div class="rsc">' : ''}<div class="score-big num" id="r-score">${r.seen ? fmt(r.score) : 0}</div>
        <div class="bigstars">${[0, 1, 2].map((i) => `<span class="st" data-i="${i}">${ART.star(false, 46)}<img src="${stamped('art/stamps/stamp-star.svg')}" alt="">${i >= r.stars && sweep('starline') ? `<small class="num stl">${fmt(c.stars[i])}</small>` : ''}</span>`).join('')}${gap ? `<span class="rgap${close ? ' close' : ''}">${r.stars >= 3 ? EM.degenerate(20) : EM.star(15)}<b class="num">${fmt(gap)}</b><small>${close ? 'SO CLOSE' : 'TO GO'}</small></span>` : ''}</div>
        ${stampsHtml([r.newBest && 'new-best', r.first && r.stars && 'first-clear', r.top && 'degenerate', r.boss && 'boss-down'].filter(Boolean))}${V ? '</div>' : ''}
        <div class="rtiles${F ? ' few' : ''}">
          ${F ? few.map((t, i) => tile(t[0], t[1], (t[3] || '') + (i === best1 ? ' top' : ''))).join('') : `${tile(fmt(r.stats.bestChain), 'BEST CHAIN')}${tile('&times;' + r.stats.maxMult, 'MULTIPLIER')}${tile(r.stats.links, 'LINKS')}${tile(r.time, 'LAP')}
          ${tile(r.stats.zoneTime.toFixed(1) + '<i>s</i>', 'IN ZONE')}${tile(r.stats.sweetTime.toFixed(1) + '<i>s</i>', 'SWEET SPOT')}${tile(r.stats.walls + (r.stats.wiped ? ` <i class="lost">&minus;${fmt(r.stats.wiped)}</i>` : ''), 'WALL HITS', r.stats.walls ? 'bad' : '')}
          ${r.stats.cams ? tile(`${Math.round(AX.spd(r.stats.camBest))}<i>${AX.kmh()}</i> <i class="won">+${fmt(r.stats.camPts)}</i>`, r.stats.cams > 1 ? 'CAMERAS' : 'CAMERA', 'wrap') : ''}`}
        </div>
        ${ghostSaved && !F ? '<p class="note tag">NEW GHOST</p>' : ''}
      </div>
      <div>
        ${r.xp ? xpBlock(r.xp) : ''}${this.g.ach.rowHtml()}
        ${F ? this.payHtml(r.pay.lines, [['Links', r.stats.links], ['In the zone', r.stats.zoneTime.toFixed(1) + ' s'], ['Sweet spot', r.stats.sweetTime.toFixed(1) + ' s'], r.cam && ['Lap', r.time], r.stats.wiped && ['Lost to walls', '&minus;' + fmt(r.stats.wiped)]], dmg, wreck) : `<div class="kicker">PAYOUT</div>
        <div class="stats pay">${r.pay.lines.map(([l, v]) => `<span>${esc(l)}</span><span>+${fmt(v)}</span>`).join('')}<span><b>Total</b></span><span class="total num" id="r-pay">0</span></div>
        <div class="rwallet"><span class="rcred"><b class="num">${fmt(p.credits)}</b><small>CREDITS</small></span><span class="rcond ${dmg ? 'hit' : ''}"${wreck ? ' hidden' : ''}>${ART.conditionCar(G.carState(p).damage, 16, 29)}<b class="num">${G.condition(p)}%</b>${dmg ? `<small>${esc(dmg.toUpperCase())}</small>` : ''}</span></div>`}
      </div></div>
      <div class="pfoot"><button class="btn primary" data-act="retry">Again</button>${wreck ? this.garageBtn() : ''}<button class="btn" data-act="back" data-to="courses" data-back>Courses</button>${wreck ? '' : this.garageBtn()}${this.menuBtn()}</div></div>`;
this.unsaved(this.el.querySelector('.rpay') ? '.rpay' : '.stats.pay');
const sEl = this.el.querySelector('#r-score'), pEl = this.el.querySelector('#r-pay'), t0 = performance.now(), dur = still() ? 0 : r.seen ? 450 : 1100;
const stars = [...this.el.querySelectorAll('.bigstars .st')], flash = this.el.querySelector('.degflash'), nStamps = this.el.querySelectorAll('.stamps .stamp').length;
if (r.xp) this.share.prepare(p);
this.g.ach.fillRow(this.el, still() ? 0 : dur + 900);
const after = (ms, f) => { const id = setTimeout(() => { if (this.name === 'results') f(); }, still() ? 0 : ms); (this.resTs ||= []).push(id); };
const lit = (s) => { s.classList.add('lit'); s.querySelector('path').setAttribute('fill', 'url(#gGold)'); }, chip = close && this.el.querySelector('.rgap');
const wEl = this.el.querySelector('.rcred b'), had = r.cr0, more = p.credits - had - r.pay.total, nAch = this.g.ach.now.length;
if (sweep('payout') && had != null && dur) { this.purse = had; wEl.style.minWidth = wEl.offsetWidth + 'px'; wEl.textContent = fmt(had); }
const paid = () => { if (this.purse == null) return; this.pour(pEl, wEl, r.pay.total); if (more > 0) after(dur + 1150 + 420 * (Math.min(3, nAch) + (nAch > 3 ? 1 : 0)), () => this.pour(this.el.querySelector('.achchip.pay') || pEl, wEl, more)); };
if (sweep('steady') && dur) this.resEnd = () => { over = true; this.purse = null; for (const e of this.el.querySelectorAll('.rfly')) e.remove(); wEl.textContent = fmt(p.credits); sEl.textContent = fmt(r.score); pEl.textContent = '+' + fmt(r.pay.total); stars.forEach((s, i) => { if (i < r.stars) lit(s); }); if (chip) chip.classList.add('pop'); if (r.top) flash.classList.add('go'); this.g.sound.ui(r.top ? 'degenerate' : r.stars ? 'star' : 'stamp'); this.countEnd(r.xp); };
let over = false;
const tick = (now) => {
if (this.name !== 'results' || over) return;
const k = dur ? Math.min(1, (now - t0) / dur) : 1, e = 1 - Math.pow(1 - k, 3);
if (!r.seen) sEl.textContent = fmt(r.score * e); pEl.textContent = '+' + fmt(r.pay.total * e);
if (k < 1) { requestAnimationFrame(tick); return; }
paid(); stars.forEach((s, i) => after(260 * i, () => { if (i < r.stars) { lit(s); this.g.sound.ui('star'); } }));
const st0 = 260 * Math.max(1, r.stars) + 200; if (chip) after(st0 - 200, () => chip.classList.add('pop'));
slamStamps(this, this.el, st0);
if (r.top) after(st0 + 380 * [r.newBest, r.first].filter(Boolean).length, () => { flash.classList.add('go'); this.g.sound.ui('degenerate'); });
if (r.xp) this.xpThen(r.xp, st0 + 380 * nStamps + 250);
};
requestAnimationFrame(tick);
}
xpThen(X, at) {
reveal(this, this.el, X, still() ? 0 : at);
const done = still() ? 0 : at + 650 + X.steps.length * 570 + 400, name = this.name;
const id = setTimeout(() => { if (this.name === name) { this.resEnd = null; this.openedMoments(X); } }, done); (this.resTs ||= []).push(id);
}
levelUp(X, L) {
const p = this.g.progress;
this.share.prepare(p);
this.moments.add({ cls: 'lvup', html: levelUpHtml(p, Object.assign({}, X, { L1: L })), ms: 2500, sound: 'levelup', on: (el) => { el.dataset.level = L; this.hold(900); } });
}
levelUpMore(L) {
const el = this.el.querySelector('.moment.lvup'); if (!el) return;
const b = el.querySelector('.lvbadge'), t = el.querySelector('.lvtitle'), tier = el.querySelector('.lvtier'), was = Number(el.dataset.level || L - 1);
el.dataset.level = L; b.innerHTML = rank(L, lvHex()); b.classList.remove('again'); void b.offsetWidth; b.classList.add('again');
t.innerHTML = ART.title('LEVEL ' + L, 'lvt', 'gold2');
if (tierOf(L).n !== tierOf(was).n) { const html = ART.title(tierOf(L).name, 'lvtn', 'gold2'); if (tier) tier.innerHTML = html; else t.insertAdjacentHTML('afterend', '<div class="lvtier">' + html + '</div>'); }
}
openedMoments(X) {
const cars = sweep('carsplash') ? X.opened.filter((o) => o.kind === 'car').slice(0, 2) : [];
if (cars.length && PZ !== 0) { const el = this.el, name = this.name; prizes().then(async (M) => { const hs = M ? await Promise.all(cars.map((o) => M.carIn(this, o.id).catch(() => null))) : []; if (this.name !== name || !this.el.querySelector('.results')) return; for (const html of hs) if (html) this.moments.add({ cls: 'carin', html, ms: 3200, sound: 'levelup', on: () => this.hold(700) }); this.openedMoments({ opened: X.opened.filter((o) => o.kind !== 'car') }); }); return; }
for (const o of X.opened) {
const go = sweep('goworld');
if (o.kind === 'region') this.moments.add({ cls: 'splash', html: go ? `<button class="spgo" data-act="region" data-region="${o.id}" aria-label="${esc(o.name || regionName(o.id))}"><img src="${stamped(`art/regions/splash-${o.id}.svg`)}" alt="">${GOARR}</button>` : `<img src="${stamped(`art/regions/splash-${o.id}.svg`)}" alt="">`, ms: 2800, sound: 'star', on: () => { this.hold(700); if (go) this.goWorld(o.id); } });
const f = o.kind === 'course' && o.id !== 'cloudbreak-crown' && foeOn(o.id);
if (f) this.moments.add({ cls: 'foecall', html: `<div class="fcbox" style="--c1:${f.c1};--c2:${f.c2}">${portraitHtml(f, 'fport')}<div>${ART.title(o.name, 'fcc', 'chrome')}${SlipsUI.who(f, 'fcw')}</div>${SLIP(44)}</div>`, ms: 3000, sound: 'degenerate', on: () => this.hold(700) });
else if (o.kind === 'course') this.moments.add({ cls: 'boss', html: `<img src="${stamped(`art/boss/boss-cloudbreak-crown-${innerWidth * (devicePixelRatio || 1) > 1400 ? 1920 : 1280}.webp`)}" alt="">`, ms: 3200, sound: 'degenerate', on: () => this.hold(700) });
}
}
goWorld(id) {
const b = this.el.querySelector('.results .pfoot [data-act="back"][data-to="courses"], .results .pfoot .goworld'); if (!b) return;
b.dataset.act = 'region'; b.dataset.region = id; delete b.dataset.to; b.className = 'btn goworld'; b.style.setProperty('--wc', REGION_TINT[id] || '#36f2ff');
b.innerHTML = `<i class="gwg"></i>${crest(id, 34)}${ART.title(regionName(id), 'gwn')}`; b.setAttribute('aria-label', regionName(id));
}
unsaved(at) {
if (G.kept.ok || G.kept.told) return; G.kept.told = true; const t = 'Not saved. Your browser is out of room, so this goes when you close it.', e = at && this.el.querySelector(at);
if (e) e.insertAdjacentHTML('afterend', `<div class="nosave line" role="status">${t}</div>`); else this.toast(t, 6000);
}
toast(msg, ms = 2400, cls = '') {
const old = this.el.querySelector('.toast'); if (old) old.remove();
this.el.insertAdjacentHTML('beforeend', `<div class="toast ${cls}" role="status">${esc(msg)}</div>`);
clearTimeout(this.toastT); this.toastT = setTimeout(() => { const t = this.el.querySelector('.toast'); if (t) t.remove(); }, ms);
}
}

