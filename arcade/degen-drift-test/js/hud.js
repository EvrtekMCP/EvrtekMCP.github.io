
import * as ART from './art.js?v=1.4.2-smooth1';
import { sweep } from './sweep.js?v=1.4.2-smooth1';
import { spd, KMH } from './access.js?v=1.4.2-smooth1';
const $ = (id) => document.getElementById(id);
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const RING = 2 * Math.PI * 27;
const MULT_COL = ['#a99cc8', '#a99cc8', '#36f2ff', '#8a5cff', '#ff3fa4', '#ff7a3c', '#ffb347', '#ffc85a', '#ffd36a', '#ffe08a', '#fff2c4'];
const CAM = '<svg class="cami" viewBox="0 0 24 18" aria-hidden="true"><path d="M8 1h8l1.6 3H21a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h3.4z" fill="currentColor"/><circle cx="12" cy="10.2" r="4.4" fill="#0b0618"/><circle cx="12" cy="10.2" r="2.2" fill="currentColor"/></svg>';
const SIDE = '<svg class="sidei" viewBox="0 0 24 18" aria-hidden="true"><rect x="5" y="5.4" width="14" height="7.2" rx="2.4" fill="currentColor" transform="rotate(-32 12 9)"/><path d="M2 15.5c3.5 1.4 7 1 9.4-.6M3.4 12.2c1.6.5 3 .4 4.2-.1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
const STAR = '<svg class="stari" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8l3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.6 5.7 21.2l1.5-7.1L1.8 9.2 9 8.4z" fill="currentColor"/></svg>';
const GLOW = { pink: '#ff3fa4', hot: '#ff7a3c', gold: '#ffb347', gold2: '#ffb347', green: '#2dff9a', cyan: '#36f2ff', grey: '#8a96c0', red: '#ff2d55', chrome: '#ff3fa4', lilac: '#a99cc8' };
const SAFE = sweep('safecolour') ? { pink: 'gold2', green: 'cyan', red: 'hot' } : { pink: 'gold2' };
const ltr = (text, tone) => { if (SAFE[tone] && document.documentElement.classList.contains('cb-safe')) tone = SAFE[tone]; return `<span class="cl">${ART.glow(text, GLOW[tone] || GLOW.pink, 'lg', 1.35)}${ART.title(text, '', tone, 1.35)}</span>`; };
const PADS = '.tc-rest, .tc-tilt, .tc-gas, .tc-slider, .tc-brake, .tc-hand, .tc-nos';
const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
export const viewIcon = (v) => { const k = { close: 1.5, chase: 1.05, far: 0.68 }[v] || 1; return `<svg class="viewi" viewBox="0 0 28 18" aria-hidden="true"><path d="M1.2 5V1.2H6M22 1.2h4.8V5M26.8 13v3.8H22M6 16.8H1.2V13" fill="none" stroke="currentColor" stroke-width="1.6" opacity="0.6"/><path transform="translate(14 ${(15.2 - 0.6 * k).toFixed(1)}) scale(${k})" d="M-6 0V-4.2L-4.6 -5L-3.2 -8.4H3.2L4.6 -5L6 -4.2V0H3.6V-1.2H-3.6V0Z" fill="currentColor"/></svg>`; };
const MARKUP = `
  <div class="snap" id="h-snap"></div>
  <div class="hud-tl">
    <svg class="angle" id="h-angle" viewBox="0 0 200 110" aria-hidden="true">
      <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="8"/>
      <path d="M38 64 L30 58 M100 20 V10 M162 64 L170 58" stroke="rgba(255,255,255,0.3)" stroke-width="2"/>
      <path id="h-angle-arc" d="M20 100" fill="none" stroke="url(#gAngle)" stroke-width="8" stroke-linecap="round"/>
      <defs><linearGradient id="gAngle" x1="0" x2="1"><stop offset="0" stop-color="#36f2ff"/><stop offset="1" stop-color="#ff3fa4"/></linearGradient></defs>
    </svg>
    <div class="speed" id="h-speedbox"><span class="num" id="h-speed">0</span><small>${KMH()}</small><span class="camcue" id="h-cam" hidden>${CAM}<b id="h-cambest"></b></span></div>
    <div class="gear"><span class="gbox num" id="h-gear">1</span><div class="rpm"><div id="h-rpm"></div></div></div>
  </div>
  <div class="hud-top"><div class="total-label">BANKED</div><div class="total num" id="h-total">0</div></div>
  <div class="chain" id="h-chain">
    <div class="chain-row">
      <span class="acc num" id="h-acc">0</span>
      <div class="multb" id="h-multb">
        <svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="27" class="mtrack"/><circle cx="32" cy="32" r="27" class="mfill" id="h-ring" transform="rotate(-90 32 32)"/></svg>
        <span class="mult num" id="h-mult">×1</span>
      </div>
      <span class="spd" id="h-spd" hidden><svg viewBox="0 0 24 15" aria-hidden="true"><path d="M3 13 A9 9 0 0 1 21 13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" opacity="0.55"/><path id="h-spdn" d="M12 13 L12 5.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="13" r="1.9" fill="currentColor"/></svg><small>SPEED</small><b class="num" id="h-spdx">×1</b></span>
    </div>
    <div class="state" id="h-state"></div>
  </div>
  <div class="pops" id="h-pops"></div>
  <div class="cos" id="h-co"></div>
  <div class="hud-bottom" id="h-row">
    <div class="cond" id="h-cond"></div>
    <div class="lapbar"><i id="h-lapfill"></i></div>
    <div class="lap"><span id="h-lap">0%</span><span id="h-time">0:00.0</span></div>
  </div>
  <div class="hud-tr">
    <button id="pause-btn" class="icon-btn" aria-label="Pause"><svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg></button>
    <div class="nosbar" id="h-nos" hidden><div id="h-nos-fill"></div><span>N2O</span></div>
  </div>
  <div class="center-msg" id="h-msg"></div>
  <div class="vf" id="h-vf"><i></i><i></i><i></i><i></i></div><div class="camstamp" id="h-stamp"></div>
  <div class="flash" id="h-flash"></div>`;
export class Hud {
constructor() {
this.root = $('hud');
this.root.innerHTML = MARKUP;
this.e = { total: $('h-total'), chain: $('h-chain'), acc: $('h-acc'), mult: $('h-mult'), multb: $('h-multb'), ring: $('h-ring'), state: $('h-state'), pops: $('h-pops'), speed: $('h-speed'), gear: $('h-gear'), rpm: $('h-rpm'), arc: $('h-angle-arc'), lap: $('h-lap'), lapfill: $('h-lapfill'), time: $('h-time'), cond: $('h-cond'), nos: $('h-nos'), nosFill: $('h-nos-fill'), msg: $('h-msg'), flash: $('h-flash'), tips: $('h-tips'),
spd: $('h-spd'), spdx: $('h-spdx'), spdn: $('h-spdn'), speedbox: $('h-speedbox'), cam: $('h-cam'), camBest: $('h-cambest'), snap: $('h-snap'), vf: $('h-vf'), stamp: $('h-stamp'), angle: $('h-angle'), co: $('h-co'), row: $('h-row') };
for (const x of [this.e.snap, this.e.vf]) x.addEventListener('animationend', (ev) => { if (ev.target === x) x.classList.remove('go'); });
this.shotAt = -1e9; this.car = null; this.bandOn = false; this.coOn = false; this.bandTop = 1e9;
this.e.ring.style.strokeDasharray = `${RING} ${RING}`;
this.last = {}; this.condKey = ''; this.big = sweep('bigbank');
this.extras = [];
}
attach(x) { this.extras.push(x); }
units() { this.e.speedbox.querySelector('small').textContent = KMH(); this.last.speed = this.last.cam = null; }
clear() {
const e = this.e; for (const x of [e.co, e.stamp, e.pops]) x.replaceChildren();
for (const x of [e.snap, e.vf]) x.classList.remove('go'); e.msg.classList.remove('show'); e.total.classList.remove('kick');
e.flash.style.transition = 'none'; e.flash.classList.remove('hit'); void e.flash.offsetWidth; e.flash.style.transition = '';
this.shotAt = -1e9; this.car = null; this.band();
}
show(on) { if (on && sweep('cleanstart')) this.clear(); this.root.classList.toggle('off', !on); for (const x of this.extras) if (x.visible) x.visible(on); }
set(key, el, text) { if (this.last[key] !== text) { this.last[key] = text; el.textContent = text; } }
update(car, sc, run, nosOwned, linkWindow) {
const e = this.e;
this.set('total', e.total, fmt(sc.total));
const live = sc.acc > 0, held = !this.big || Math.round(sc.acc) >= 1 || (sc.inZone && sc.drifting);
e.chain.classList.toggle('live', this.big ? held : live || sc.drifting);
if (held) this.set('acc', e.acc, '+' + fmt(sc.acc));
const m = Math.max(1, Math.round(sc.mult * 4) / 4);
if (this.last.m !== m && held) {
const up = m - (this.last.m || 1);
this.last.m = m; e.mult.textContent = '×' + (Number.isInteger(m) ? m : m.toFixed(1)); e.multb.style.setProperty('--mc', MULT_COL[Math.min(MULT_COL.length - 1, Math.floor(m))]);
e.multb.classList.remove('bump', 'bump2'); void e.multb.offsetWidth; if (m > 1 && up > 0) e.multb.classList.add(up >= 2 ? 'bump2' : 'bump');
}
const st = sc.inZone && sc.drifting ? (sc.sweet ? 'sweet' : 'zone') : sc.linkOpen ? 'linkwin' : sc.drifting ? 'drift' : '';
const f = sc.linkOpen ? Math.max(0, sc.linkT / linkWindow) : st === 'sweet' ? (sc.holdFrac ?? 1) : st === 'zone' ? 1 : 0;
const off = (RING * (1 - f)).toFixed(1);
if (this.last.off !== off) { this.last.off = off; e.ring.style.strokeDashoffset = off; }
if (this.last.st !== st && held) {
this.last.st = st; e.state.className = 'state ' + st; e.multb.dataset.st = st; e.chain.dataset.st = st;
e.state.textContent = { sweet: 'SWEET SPOT', zone: 'IN THE ZONE', linkwin: 'LINK IT', drift: 'SLIDING', '': '' }[st];
}
const paying = sc.inZone && sc.drifting && sc.speedF !== undefined, sf = paying ? sc.speedF : -1, q = sf < 0 ? -1 : Math.round(sf * 20) / 20;
if (this.last.sf !== q) {
this.last.sf = q;
const band = q < 0 ? '' : q <= 0 ? '0' : q < 0.8 ? '1' : q < 1.1 ? '2' : q < 1.4 ? '3' : '4';
e.spd.hidden = q < 0; e.spd.dataset.pay = band; e.speedbox.dataset.pay = band;
if (q >= 0) {
e.spdx.textContent = '×' + (q <= 0 ? '0' : String(+q.toFixed(2)));
e.spd.style.setProperty('--ps', (0.86 + 0.3 * Math.min(1, Math.max(0, (q - 0.5) / 1.5))).toFixed(3));
e.spdn.setAttribute('transform', `rotate(${(-80 + 160 * Math.min(1, q / 2)).toFixed(0)} 12 13)`);
}
}
this.set('speed', e.speed, String(Math.round(spd(car.speed * 3.6))));
const cam = run.cam || null, heat = cam ? car.speed * 3.6 / (cam.best || cam.ref) : 0, ck = cam ? cam.best + ':' + (heat >= 1 ? 4 : heat >= 0.94 ? 3 : heat >= 0.86 ? 2 : 1) : '';
if (this.last.cam !== ck) {
this.last.cam = ck; e.cam.hidden = !cam; e.speedbox.dataset.cam = ck ? ck.split(':')[1] : '';
if (cam) e.camBest.textContent = cam.best ? String(Math.round(spd(cam.best))) : '';
}
this.set('gear', e.gear, car.gear < 0 ? 'R' : String(car.gear));
const rp = Math.min(1, car.rpm / car.T.car.redline);
e.rpm.style.transform = `scaleX(${rp.toFixed(3)})`; e.rpm.classList.toggle('red', rp > 0.92);
const a = Math.min(70, Math.abs(car.beta) * 57.3), th = a / 70 * Math.PI, x = 100 - 80 * Math.cos(th), y = 100 - 80 * Math.sin(th);
const d = a < 0.5 ? 'M20 100' : `M20 100 A80 80 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}`;
if (this.last.arc !== d) { this.last.arc = d; e.arc.setAttribute('d', d); }
const pr = Math.max(0, Math.min(1, run.progress));
this.set('lap', e.lap, Math.floor(pr * 100) + '%');
if (this.last.pr !== Math.floor(pr * 200)) { this.last.pr = Math.floor(pr * 200); e.lapfill.style.transform = `scaleX(${pr.toFixed(3)})`; }
const t = run.time; this.set('time', e.time, Math.floor(t / 60) + ':' + (t % 60).toFixed(1).padStart(4, '0'));
e.nos.hidden = !nosOwned;
if (nosOwned) { e.nosFill.style.transform = `scaleX(${car.nosCharge.toFixed(3)})`; e.nos.classList.toggle('on', car.nosOn); }
for (const xx of this.extras) if (xx.frame) xx.frame(car, sc, run);
}
condition(dmg, pct) {
const key = JSON.stringify(dmg) + pct; if (key === this.condKey) return; this.condKey = key;
this.e.cond.innerHTML = ART.conditionCar(dmg) + `<span class="num">${pct}%</span>`;
if (sweep('hudread')) this.e.cond.dataset.low = pct < 20 ? '2' : pct < 40 ? '1' : '0';
}
pop(text, cls) {
const d = document.createElement('div'); d.className = 'pop ' + cls; d.textContent = text;
this.e.pops.appendChild(d); d.addEventListener('animationend', () => d.remove()); setTimeout(() => d.remove(), 8000);
while (this.e.pops.children.length > 3) this.e.pops.firstChild.remove();
}
popHtml(html, cls) { this.pop('', cls); this.e.pops.lastChild.innerHTML = html; return this.e.pops.lastChild; }
callout(kind, words, num, tone, numTone = tone) {
const box = this.e.co, d = document.createElement('div');
d.className = 'co ' + kind; d.setAttribute('aria-label', words + (num ? ' ' + num : ''));
d.innerHTML = `<span class="cw">${ltr(words, tone)}</span>${num ? `<span class="cn">${ltr(num, numTone)}</span>` : ''}`;
const gone = () => { if (d.isConnected) { d.remove(); this.band(); } };
d.addEventListener('animationend', (ev) => { if (ev.target === d) gone(); }); setTimeout(gone, 8000);
box.prepend(d); while (box.children.length > 2) box.lastChild.remove();
this.band();
return d;
}
say(e) {
if (this.mute && e.type !== 'hit' && e.type !== 'scrape') return null;
const t = e.type, n = (v) => '+' + fmt(v);
if (t === 'link') return this.callout('link', 'LINKED', '×' + e.mult, 'gold2', 'hot');
if (t === 'bank' && this.big) return this.bank(e);
if (t === 'bank') return this.callout('bank', 'BANKED', n(e.value), 'green', 'gold2');
if (t === 'switch') return this.callout('switch', 'SWITCHBACK', e.points > 0 ? n(e.points) : '×' + e.mult, 'pink', e.points > 0 ? 'gold2' : 'hot');
if (t === 'kiss') return this.callout('kiss', 'WALL KISS', e.points > 0 ? n(e.points) : null, 'pink', 'gold2');
if (t === 'brush') return this.callout('brush', 'WALL BRUSH', n(e.points), 'cyan', 'gold2');
if (t === 'scrape') return this.callout('scrape', 'WALL SCRAPE', null, 'grey');
if (t === 'hit') return this.callout('hit', 'WALL HIT', e.lost > 0 ? '−' + fmt(e.lost) : null, 'red');
if (t === 'spin') { const k = Math.max(1, Math.min(3, e.turns || 1)); return this.callout(['spin', 'spin s720', 'spin s1080'][k - 1], (360 * k) + '!', n(e.points), ['gold', 'hot', 'pink'][k - 1], k > 1 ? 'gold' : 'gold2'); }
if (t === 'selfie') return this.callout('selfie', 'REVERSE SELFIE', n(e.points), 'chrome', 'gold');
return null;
}
bank({ value: v, first }) {
if (v < 250 && !first && !this.root.classList.contains('proving')) return null;
const k = v < 1500 ? 0 : v < 6000 ? 1 : v < 20000 ? 2 : v < 60000 ? 3 : 4, d = this.callout('bank b' + k, 'BANKED', '+' + fmt(v), ['green', 'green', 'green', 'gold', 'hot'][k], ['gold2', 'gold2', 'gold2', 'hot', 'gold'][k]);
if (k > 1) { const T = this.e.total; T.classList.remove('kick'); void T.offsetWidth; T.classList.add('kick'); }
return d;
}
viewName(v) { for (const x of this.e.co.querySelectorAll('.view')) x.remove(); const d = this.callout('view', v.toUpperCase(), null, 'cyan'); d.insertAdjacentHTML('afterbegin', viewIcon(v)); this.band(); }
carAt(b) { this.car = b; if (this.bandOn && b && b.y + b.h > this.bandTop) this.band(); }
band() {
const e = this.e, co = e.co, st = e.stamp.firstElementChild, coFresh = !this.coOn;
let calls = [...co.children].filter((x) => x.offsetHeight > 0);
this.bandOn = calls.length > 0 || !!st; this.coOn = calls.length > 0;
if (!this.bandOn) { this.bandTop = 1e9; return; }
const R = this.root.getBoundingClientRect(), W = R.width, H = R.height, gap = Math.max(4, Math.round(0.008 * H));
const car = this.car, top = (car ? car.y + car.h : 0.75 * H) + gap;
const row = e.row.getBoundingClientRect(), foot = (row.height > 0 ? row.top - R.top : H) - gap;
let L = 0.02 * W, Rr = 0.98 * W;
const T = $('touch');
if (T && !T.hidden) for (const p of T.querySelectorAll(PADS)) {
const r = p.getBoundingClientRect(); if (r.width < 1 || p.hidden || +getComputedStyle(p).opacity < 0.05) continue;
if (r.bottom - R.top < top || r.top - R.top > foot) continue;
const x0 = r.left - R.left, x1 = r.right - R.left;
if ((x0 + x1) / 2 < W / 2) L = Math.max(L, x1 + (p.classList.contains('tc-rest') ? 26 : 0) + gap); else Rr = Math.min(Rr, x0 - (p.classList.contains('tc-rest') ? 26 : 0) - gap);
}
const cg = parseFloat(getComputedStyle(co).rowGap) || 0, sh = st ? st.offsetHeight : 0, sw = st ? st.offsetWidth : 0;
const fit = (list) => { const h = list.reduce((a, x) => a + x.offsetHeight, 0) + Math.max(0, list.length - 1) * cg + (st ? sh + (list.length ? gap : 0) : 0), w = Math.max(sw, ...list.map((x) => x.offsetWidth)); return Math.min(1, (Rr - L) / w, (foot - top) / h); };
let s = fit(calls); const big = this.big && calls.filter((x) => x.matches('.b3, .b4'));
if (big && big.length) for (const c of ['bare', 'lo']) if (s < 0.8) { for (const x of big) x.classList.add(c); s = fit(calls); }
if (s < 0.8 && calls.length > 1) { for (const x of calls.slice(1)) x.remove(); calls = calls.slice(0, 1); s = fit(calls); }
s = Math.max(0.55, s);
const at = (w) => (Rr - L < w * s ? (L + Rr) / 2 : Math.max(L + w * s / 2, Math.min(Rr - w * s / 2, W / 2))) - w * s / 2;
let y = foot;
if (st) { y -= sh * s; e.stamp.style.transform = `translate(${at(sw).toFixed(1)}px, ${y.toFixed(1)}px) scale(${s.toFixed(3)})`; y -= gap; }
if (calls.length) { const w = co.offsetWidth, h = co.offsetHeight; co.style.transition = coFresh ? 'none' : ''; co.style.transform = `translate(${at(w).toFixed(1)}px, ${(y - h * s).toFixed(1)}px) scale(${s.toFixed(3)})`; }
this.bandTop = top - gap; this.bandS = s; this.gap = gap;
}
camera({ kmh, points, base, extra, slide, best }) {
const d = document.createElement('div'), e = this.e; d.className = 'pop cam' + (best ? ' best' : '');
const own = base ?? points, more = slide ? (extra ?? points - own) : 0;
d.innerHTML = `${CAM}<span class="ck">${ltr(String(Math.round(spd(kmh))), best ? 'gold' : 'chrome')}</span><span class="cu">${ltr(KMH(), 'cyan')}</span>${own > 0 ? `<span class="cn">${ltr('+' + fmt(own), 'gold2')}</span>` : ''}${more > 0 ? `<i>${SIDE}${ltr('+' + fmt(more), 'pink')}</i>` : ''}${best ? STAR : ''}`;
d.setAttribute('aria-label', `${Math.round(spd(kmh))} ${KMH()}${own > 0 ? ' +' + fmt(own) : ''}${more > 0 ? ' +' + fmt(more) : ''}`);
d.addEventListener('animationend', (ev) => { if (ev.target === d) { d.remove(); this.band(); } }); setTimeout(() => { if (d.isConnected) { d.remove(); this.band(); } }, 8000);
e.stamp.replaceChildren(d); e.vf.dataset.best = best ? '1' : '0';
const T = this.e.total; if (points > 0) { T.classList.remove('kick'); void T.offsetWidth; T.classList.add('kick'); }
this.band();
const now = performance.now(), lit = now - this.shotAt > 1000, go = (x) => { x.classList.remove('go'); void x.offsetWidth; x.classList.add('go'); };
if (lit) { this.shotAt = now; go(e.snap); }
go(e.vf);
return lit ? (still() ? 0.35 : 1) : 0;
}
frameCar(b) {
const px = Math.max(b.w * 0.2, 12), py = Math.max(b.h * 0.2, 10), pb = this.bandOn ? Math.min(py, Math.max(2, (this.gap || py) - 2)) : py, v = this.e.vf.style;
v.left = (b.x - px).toFixed(1) + 'px'; v.top = (b.y - py).toFixed(1) + 'px'; v.width = (b.w + 2 * px).toFixed(1) + 'px'; v.height = (b.h + py + pb).toFixed(1) + 'px';
}
swing({ mult, style, row }) {
if (this.mute) return;
for (const old of this.e.co.querySelectorAll('.swing')) old.remove();
const r = Math.min(5, row), d = this.callout('switch swing', `SWITCHBACK${mult > 1 ? ` ×${mult}` : ''}`, '+' + fmt(style), ['pink', 'pink', 'pink', 'hot', 'gold2', 'gold'][r], 'gold2');
d.style.setProperty('--row', r); d.dataset.row = r;
const m = this.e.multb; m.classList.remove('refill'); void m.offsetWidth; m.classList.add('refill');
}
msg(text) { const m = this.e.msg; m.textContent = text; m.classList.remove('show'); void m.offsetWidth; m.classList.add('show'); }
flash() { const f = this.e.flash; f.classList.add('hit'); setTimeout(() => f.classList.remove('hit'), 60); }
}

