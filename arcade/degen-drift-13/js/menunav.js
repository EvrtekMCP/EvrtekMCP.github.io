
const DIR = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', KeyA: 'l', KeyD: 'r', KeyW: 'u', KeyS: 'd' };
const PRESS = ['Enter', 'NumpadEnter', 'Space'];
const WHAT = 'button, [data-act], [data-hold], input', SCROLLS = /auto|scroll/;
const text = (e) => !!e && e.matches && e.matches('input[type="text"]'), range = (e) => !!e && e.matches && e.matches('input[type="range"]');
const now = () => performance.now(), seen = (e) => { const r = e.getBoundingClientRect(); return r.width >= 2 && r.height >= 2 && getComputedStyle(e).visibility !== 'hidden'; };
const listOf = (el, root, known = new Map()) => { const up = el.parentElement; if (!up || up === root || !root.contains(up)) return null; if (known.has(up)) return known.get(up); const c = getComputedStyle(up), L = SCROLLS.test(c.overflowY) || SCROLLS.test(c.overflowX) ? up : listOf(up, root, known); known.set(up, L); return L; };
const idOf = (e) => (e.id || '') + JSON.stringify(Object.entries(e.dataset).filter(([k]) => !/^(sure|done|v|i)$/.test(k)).sort()) + (e.dataset.act === 'info' ? e.dataset.i : '');
const hostOf = (e) => (e.matches('input') ? e.closest('.tsl, .sl, .namebox') : e.matches('.cplate') ? e.querySelector('.cpin') || e.querySelector('.cpv') : e) || e;
export class MenuNav {
constructor(game) {
this.g = game; this.ui = game.ui; this.root = game.ui.el;
this.on = false; this.dev = 'keys'; this.sel = null; this.host = null; this.key = ''; this.mem = new Map(); this.down = new Set(); this.prev = []; this.since = 0; this.worked = 0;
addEventListener('keydown', (e) => this.keydown(e), true);
addEventListener('keyup', (e) => { this.down.delete(e.code); if (e.code === 'Space' && this.on && this.ui.name && !text(e.target)) e.preventDefault(); }, true);
addEventListener('blur', () => this.down.clear());
addEventListener('focusin', (e) => { this.clicked = now() - this.ptrAt < 700 ? e.target : null; if (this.tabbed && this.list().some((c) => c.el === e.target)) { this.tabbed = false; this.on = true; this.select(e.target); } });
this.ptrAt = -1e9; this.clicked = null; for (const t of ['pointerdown', 'pointerup']) addEventListener(t, () => { this.ptrAt = now(); }, true);
addEventListener('pointerdown', () => this.off(), true);
addEventListener('pointermove', (e) => { const m = this.mouse; if (!m || !this.on) { this.mouse = [e.screenX, e.screenY]; return; } if (Math.hypot(e.screenX - m[0], e.screenY - m[1]) > 5) { this.mouse = null; this.off(); } }, true);
}
over() { const a = this.root.querySelector('.achfull:not(.out)'); if (a) return a; const m = this.ui.moments.cur; return m && m.el.querySelector('[data-act]') ? m.el : null; }
screen() {
const o = this.over(), n = this.ui.name; if (o) return o.className;
return n === 'courses' ? n + this.ui.region : n === 'course' ? n + this.g.cardCourse.id : n === 'pause' && this.g.pg ? 'pause' + (this.root.querySelector('.pgcard') ? 'card' : 'pg') : n || '';
}
list() {
const all = [...(this.over() || this.root).querySelectorAll(WHAT)].filter((e) => !e.disabled && !e.matches(this.dev === 'pad' ? '.ver, .chit, .fsbtn, .keysup #pname' : '.ver, .chit'));
const out = [], known = new Map();
for (const el of all) {
if (!seen(el)) continue; const q = el.getBoundingClientRect();
const c = { el, l: q.left, t: q.top, r: q.right, b: q.bottom, S: listOf(el, this.root, known), off: false };
for (const k of all) if (k !== el && el.contains(k)) c.r = Math.min(c.r, k.getBoundingClientRect().left - 4);
if (c.S) { const s = c.S.getBoundingClientRect(), x = (c.l + c.r) / 2, y = (c.t + c.b) / 2; c.off = x < s.left || x > s.right || y < s.top || y > s.bottom; }
if (!c.off && !this.bare(c)) continue;
out.push(c);
}
return out;
}
bare(c) {
for (const [x, y] of [[0.5, 0.5], [0.2, 0.5], [0.8, 0.5], [0.5, 0.2], [0.5, 0.8]]) { const h = document.elementFromPoint(c.l + (c.r - c.l) * x, c.t + (c.b - c.t) * y); if (h && (h === c.el || c.el.contains(h))) return true; }
return false;
}
main() {
const q = (...ss) => { let e = null; for (const s of ss) { const L = [...(this.over() || this.root).querySelectorAll(s)].filter((x) => !x.disabled), v = L.find(seen); if (v) return v; e = e || L[0]; } return e; };
const n = this.ui.name, lit = '.btn.primary:not(:disabled):not(.small)';
return (n === 'worlds' && q('.cplate.cur', '.cplate:not(.locked)', '.wcard.cur', '.wcard'))
|| (n === 'courses' && q('.ccard.next', '.ccard.cur', '.ccard:not(.locked)', '.ccard'))
|| (n === 'slots' && q('.slot.main .slotgo', '.slotgo:not(:disabled)')) || (n === 'pick' && q('.pcol')) || (n === 'newgo' && q('.ngbtn'))
|| (n === 'name' && (this.dev === 'pad' ? q('.nk') || (this.ui.nameValue().trim() && q('[data-act="nameok"]:not(:disabled)')) || q('[data-act="nameskip"]') : q('#pname')))
|| (n === 'garage' && q('.glist .part.on', '.glist .rb .btn:not(:disabled)', '.glist .part.tappable', '.glist .sw')) || (n === 'shop' && q('.carcard.view')) || (n === 'tuning' && q('.glist input', '.glist button'))
|| (n === 'settings' && q('.tab.on', '.opt:not(.swopt) .seg .on')) || (n === 'ach' && q('.achfull [data-af="go"]', '.achcell.sel'))
|| q(lit, '.btn.cyan:not(.lvbrag)', '[data-back]', 'button:not(:disabled)');
}
sync() {
const k = this.screen();
if (k !== this.key) { this.key = k; this.drop(); this.since = now(); this.at = null; this.heldDir = this.dir; this.next = Infinity; }
if (!this.on || !k) return;
if (this.sel && this.sel.isConnected && !this.sel.disabled) { if (!this.host.classList.contains('nsel')) this.host.classList.add('nsel'); return; }
if (/moment/.test(k) && !this.at) return;
const w = this.at || this.mem.get(k), all = [...(this.over() || this.root).querySelectorAll(WHAT)].filter((e) => !e.closest('.setpane[hidden]'));
let el = w && ((all.find((e) => idOf(e) === w.id && !e.disabled)) || (w.row && all.find((e) => idOf(e) === w.row)));
if (el && this.dev === 'pad' && el.matches('.fsbtn')) el = null;
if (!el && this.at) { const c = this.list().filter((x) => !x.off).sort((a, b) => this.far(a) - this.far(b))[0]; el = c && c.el; }
el = el || this.main();
if (el && !seen(el)) { if (now() - this.since < 2500) return; const c = this.list().find((x) => !x.off); el = c && c.el; }
if (el) this.select(el, !!this.at);
}
far(c) { return Math.hypot((c.l + c.r) / 2 - this.at.x, (c.t + c.b) / 2 - this.at.y); }
drop() { if (this.host) this.host.classList.remove('nsel', 'nsh'); if (this.shape) this.shape.classList.remove('nlit'); this.sel = this.host = this.shape = null; }
select(el, quiet = false) {
this.drop(); this.sel = el; this.host = hostOf(el);
this.host.classList.add('nsel'); if (!quiet) this.host.classList.add('nsh');
document.documentElement.classList.add('navkeys');
if (el.tabIndex < 0) el.tabIndex = 0;
if (document.activeElement !== el) el.focus({ preventScroll: true });
this.view(el);
if (el.matches('.cplate.dist')) { this.shape = this.root.querySelector(`.chit[data-region="${el.dataset.region}"]`); if (this.shape) this.shape.classList.add('nlit'); }
if (el.matches('.achcell') && !el.classList.contains('sel')) this.ui.act('ach-pick', { id: el.dataset.id });
const r = el.getBoundingClientRect(), row = el.parentElement.closest('.part[data-act], .carcard');
this.at = { id: idOf(el), row: row ? idOf(row) : null, x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 };
this.mem.set(this.key, this.at);
}
view(el) {
const S = listOf(el, this.root); if (!S) return;
const a = S.getBoundingClientRect(), b = (hostOf(el)).getBoundingClientRect(), m = Math.min(28, Math.max(6, (a.height - b.height) / 2)), n = Math.min(28, Math.max(6, (a.width - b.width) / 2));
if (S.scrollHeight > S.clientHeight + 1) { if (b.top < a.top + m) S.scrollTop -= a.top + m - b.top; else if (b.bottom > a.bottom - m) S.scrollTop += b.bottom - a.bottom + m; }
const C = getComputedStyle(S); if (S.scrollWidth > S.clientWidth + 1 && SCROLLS.test(C.overflowY) && S.scrollHeight > S.clientHeight + 1) S.scrollLeft = b.width > a.width * 0.7 ? 0 : Math.max(0, S.scrollLeft + b.right + 8 - a.left - S.clientWidth);
else if (S.scrollWidth > S.clientWidth + 1) { if (b.left < a.left + n) S.scrollLeft -= a.left + n - b.left; else if (b.right > a.right - n) S.scrollLeft += b.right - a.right + n; }
}
off() {
if (!this.on) return; this.on = false; this.mouse = null;
const el = this.sel; this.drop(); this.at = null; document.documentElement.classList.remove('navkeys');
if (el && document.activeElement === el && !text(el)) el.blur();
}
wake() { if (this.on && this.sel) return true; const was = this.root.querySelector('.achcell.sel'); this.on = true; this.sync(); if (was && this.sel === was) return true; return false; }
still() { const t = now() - this.ui.shownAt; if (!/^(results|duel-)/.test(this.ui.name) || t > 2500 || (t > 1200 && now() - this.worked > 400)) return false; this.worked = now(); return true; }
move(d, rep = false) {
const f = document.activeElement; if (!this.on && (d === 'l' || d === 'r') && range(f) && this.root.contains(f)) { this.on = true; this.select(f, true); }
if (!this.wake()) { if (this.on && !this.sel) { const c = this.list().filter((x) => !x.off)[0]; if (c) this.select(c.el); } return; }
const el = this.sel, side = d === 'l' || d === 'r';
if (range(el) && side) { const v = el.value; if (d === 'r') el.stepUp(); else el.stepDown(); if (el.value !== v) { el.dispatchEvent(new Event('input', { bubbles: true })); clearTimeout(this.letGo); this.letGo = setTimeout(() => { if (el.isConnected) el.dispatchEvent(new Event('change', { bubbles: true })); }, 260); if (!rep) this.tick(); } return; }
const all = this.list(), t = this.pickTo(all, el, d, rep);
if (t) { this.select(t.el, rep); this.tick(); }
}
tick() { this.g.sound.ui('tally', 0); }
pickTo(all, el, d, rep = false) {
const c = all.find((x) => x.el === el); if (!c) return all.find((x) => !x.off) || null;
const v = d === 'u' || d === 'd', neg = d === 'l' || d === 'u';
const gap = (x) => (d === 'r' ? x.l - c.r : d === 'l' ? c.l - x.r : d === 'd' ? x.t - c.b : c.t - x.b), size = (x) => (v ? x.b - x.t : x.r - x.l);
const mid = (x, y) => (y ? (x.t + x.b) / 2 : (x.l + x.r) / 2), ahead = (x) => x !== c && (mid(x, v) - mid(c, v)) * (neg ? -1 : 1) > 2 && gap(x) > -0.4 * Math.min(size(x), size(c));
const aside = (x) => (v ? Math.max(0, x.l - c.r, c.l - x.r) : Math.max(0, x.t - c.b, c.t - x.b)), skew = (x) => Math.abs(mid(x, !v) - mid(c, !v));
const best = (L, f) => L.reduce((a, x) => (!a || f(x) < f(a) ? x : a), null);
const plain = (L) => { const M = L.filter((x) => { const o = x.el.matches('.ib') && x.el.closest('.opt'); return !x.el.matches('.ib') || (o && !all.some((y) => y !== x && o.contains(y.el))); }); return M.length ? M : L; };
if (c.S) {
const L = all.filter((x) => x.S === c.S && ahead(x));
if (v && L.length) { const P = plain(L), g = Math.min(...P.map(gap)); return best(P.filter((x) => gap(x) < g + 12), (x) => aside(x) * 4 + skew(x)); }
if (!v) {
const row = L.filter((x) => aside(x) === 0 && !x.el.matches('.ib')); if (row.length) return best(row, (x) => Math.max(0, gap(x)) + skew(x) * 0.3);
const o = c.el.closest('.opt'), i = o && (d === 'r' ? all : L).find((x) => x !== c && x.el.matches('.ib') && o.contains(x.el)) || o && c.el.matches('.ib') && L.find((x) => o.contains(x.el)); if (i) return i;
}
}
const O = all.filter((x) => !x.off && (!c.S || x.S !== c.S) && ahead(x));
if (O.length) return best(O, (x) => Math.max(0, gap(x)) + skew(x) * 0.3 + (aside(x) ? 40 + aside(x) * 2.5 : 0));
if (rep) return null;
const back = all.filter((x) => !x.off && x !== c && (v || aside(x) === 0));
return best(back, (x) => (neg ? -1 : 1) * (v ? x.t : x.l) + (aside(x) ? aside(x) * 0.5 : 0) + skew(x) * 0.1);
}
press() {
if (!this.wake()) { this.ui.skipCount(); return; }
if (this.still()) { if (!this.ui.moments.up()) this.ui.skipCount(); return; }
const el = this.sel; if (!el || !el.isConnected) return;
if (text(el) && this.dev === 'pad') { this.ui.nameKeys(true); return; }
if (text(el) || range(el)) return;
el.classList.add('pressed'); setTimeout(() => el.classList.remove('pressed'), 110);
el.click(); if (this.g.loading) { if (document.activeElement) document.activeElement.blur(); } else this.sync();
}
turn(d) {
const T = [...this.root.querySelectorAll('.tab, .achtab, [role="tab"]')].filter(seen), C = T.length ? T : [...this.root.querySelectorAll('.carcard, .stcar:not(:disabled)')]; if (C.length < 2) return false;
if (!this.wake()) return true;
const i = C.findIndex((e) => e.matches('.on, .view, .cur')), j = T.length ? (i + d + C.length) % C.length : Math.max(0, Math.min(C.length - 1, i + d)); if (j === i) return true;
const t = C[j], list = T.length && this.sel && !T.includes(this.sel) && listOf(this.sel, this.root);
if (list) { this.at = null; this.mem.delete(this.key); } else if (!T.length || this.sel === C[i]) this.at = { id: idOf(t), row: null, x: 0, y: 0 };
this.drop(); t.click(); this.sync(); return true;
}
keydown(e) {
const g = this.g, ui = this.ui, c = e.code; if (this.synth || e.ctrlKey || e.altKey || e.metaKey) return;
if (PRESS.includes(c) && (g.loading || (g.tipScreen && g.tipScreen.up)) && this.root.contains(document.activeElement)) e.preventDefault();
if (!ui.name) { this.on = true; this.dev = 'keys'; return; }
const go = PRESS.includes(c);
if (g.loading) { if (go) e.preventDefault(); return; }
if (g.input.capturing) return;
const take = () => { e.preventDefault(); e.navTook = true; this.dev = 'keys'; };
if (ui.slips.up()) { if (e.repeat && go) { take(); e.stopImmediatePropagation(); } return; }
if (c === 'Tab') { this.tabbed = true; this.dev = 'keys'; setTimeout(() => { this.tabbed = false; }, 0); return; }
if (e.key.length === 1 && e.key !== ' ' && !text(e.target) && this.root.querySelector('.namekeys')) { const i = this.root.querySelector('#pname'); this.off(); i.focus(); i.setSelectionRange(i.value.length, i.value.length); this.dev = 'keys'; return; }
const box = text(e.target), d = DIR[c];
if (box && c !== 'ArrowUp' && c !== 'ArrowDown') return;
if (d) {
take(); if (!e.repeat) g.input.keys.add(c);
if (e.repeat) { if (!this.down.has(c) || now() - this.repT < 90) return; } else if (this.still()) { this.wake(); return; } else this.down.add(c);
this.repT = now(); this.sync(); this.move(d, e.repeat);
} else if (go) {
const f = document.activeElement; if (!this.on && f && f !== this.clicked && this.root.contains(f) && this.list().some((x) => x.el === f)) { this.on = true; this.select(f, true); }
this.sync(); if (this.on && this.sel && this.sel.dataset.hold && this.sel === document.activeElement) { e.navTook = true; return; }
take(); if (this.over()) e.stopImmediatePropagation(); if (e.repeat) return;
if (ui.moments.up() && !this.sel) { this.on = true; ui.moments.next(); return; }
this.press();
} else if ((c === 'KeyQ' || c === 'KeyE') && !e.repeat) { this.sync(); if (this.turn(c === 'KeyE' ? 1 : -1)) take(); }
}
frame() {
const g = this.g, ui = this.ui, p = g.input.pad, b = (i) => !!(p && p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.5));
const x = p ? p.axes[0] || 0 : 0, y = p ? p.axes[1] || 0 : 0, X = Math.abs(x) > 0.6 && Math.abs(x) >= Math.abs(y), Y = Math.abs(y) > 0.6 && !X;
const dir = b(14) || (X && x < 0) ? 'l' : b(15) || (X && x > 0) ? 'r' : b(12) || (Y && y < 0) ? 'u' : b(13) || (Y && y > 0) ? 'd' : null, A = b(0);
this.dir = dir; const L = b(4), R = b(5), was = this.prev; this.prev = [L, R];
if (ui.name !== this.wasUi) { this.wasUi = ui.name; const pb = document.getElementById('pause-btn'); if (pb) pb.tabIndex = ui.name ? -1 : 0; }
if (!ui.name) { if (dir || A || b(7)) { this.on = true; this.dev = 'pad'; } if (g.state === 'run' || g.state === 'countdown') this.mem.clear(); if (this.key) { this.key = ''; this.drop(); this.at = null; } document.documentElement.classList.remove('navkeys'); return; }
if (g.input.capturing) { if (g.input.edge('PadB')) { const f = g.input.capturing; g.input.capturing = null; f(null); } return; }
this.sync();
const a = g.input.edge('PadA') || (/^(start|title)$/.test(ui.name) && g.input.edge('PadPause'));
if (p && (dir || a || (L && !was[0]) || (R && !was[1])) && this.dev !== 'pad') { this.dev = 'pad'; if (this.sel && this.sel.matches('.fsbtn')) { this.drop(); this.sync(); return; } }
if (ui.name === 'name' && this.on && this.dev === 'pad' && !ui.keysShut && (dir || a)) { if (ui.nameKeys(true)) { this.heldDir = dir; this.next = Infinity; return; } }
if (p && this.root.querySelector('.namekeys')) { if (g.input.edge('PadPause')) { ui.nameDone(); return; } if (g.input.edge('PadX')) { ui.nameKey('del'); this.tick(); } }
if (this.holding) { if (A && this.holding.isConnected) return; this.synthKey(this.holding, 'keyup'); this.holding = null; }
if (ui.slips.up()) { if (!this.foeT) this.foeT = now(); if (a && now() - this.foeT > 250 && performance.now() > (ui.slips.deafTo || 0)) ui.slips.end(); return; } this.foeT = 0;
if (a) {
if (ui.moments.up() && !this.sel) { this.on = true; ui.moments.next(); return; }
if (this.on && this.sel && this.sel.dataset.hold) { this.holding = this.sel; this.synthKey(this.sel, 'keydown'); return; }
this.press(); return;
}
if (L && !was[0]) this.turn(-1); else if (R && !was[1]) this.turn(1);
if (dir !== this.heldDir) { this.heldDir = dir; if (dir) { this.next = Infinity; if (this.still()) this.wake(); else { this.next = now() + 350; this.move(dir); } } }
else if (dir && now() > this.next) { this.next = now() + 110; this.move(dir, true); }
}
synthKey(el, type) { this.synth = true; el.dispatchEvent(new KeyboardEvent(type, { key: 'Enter', code: 'Enter' })); this.synth = false; }
}

