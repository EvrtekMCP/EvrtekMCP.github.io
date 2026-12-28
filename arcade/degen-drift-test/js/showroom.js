
import * as THREE from '../vendor/three/three.module.min.js?v=1.5.2-t1';
import * as ART from './art.js?v=1.5.2-t1';
import * as G from './garage.js?v=1.5.2-t1';
import * as TF from './tunefigs.js?v=1.5.2-t1';
import { figOf, unitOf } from './access.js?v=1.5.2-t1';
import * as CB from './classbadges.js?v=1.5.2-t1';
import { barsHtml } from './statbars.js?v=1.5.2-t1';
import { levelLock, stamped } from './levelui.js?v=1.5.2-t1';
import { BODIES } from './carbodies.js?v=1.5.2-t1';
import { carById, bodyOf } from './data/cars.js?v=1.5.2-t1';
import { SETUP } from './data/upgrades.js?v=1.5.2-t1';
import { sweep } from './sweep.js?v=1.5.2-t1';
import { NAME_BOARD, ROOM } from './garageroom.js?v=1.5.2-t1';
const fmt = (n) => Math.round(n).toLocaleString('en-US'), still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
const W = 420, H = 150;
const TALL = { hat: [2.31, 1.11], bare: [1.52, 0.9] }, LONG = 2.64;
export const make = (ui) => new Showroom(ui);
class Showroom {
constructor(ui) {
this.ui = ui; this.g = ui.g; this.on = { cars: sweep('shopcars'), drive: sweep('shopdrive'), clear: sweep('carclear'), tune: sweep('tunecards'), looks: sweep('swatches') };
this.files = new Map(); this.picks = []; this.all = false;
if (this.on.tune) ui.el.addEventListener('change', (e) => { if (e.target.dataset && e.target.dataset.setup) { this.thumb = false; if (!this.running) this.show(true); } });
}
pic(id, paint, lock = 0) { return `<span class="cpic${lock ? ' dark' : ''}" style="--cl:${CB.colour(carById(id).type)}"><canvas class="carside" width="${W}" height="${H}" data-body="${bodyOf(id)}" data-paint="${paint}"${lock ? ' data-dark="1"' : ''} aria-hidden="true"></canvas>${lock ? levelLock(lock) : ''}</span>`; }
fill() {
for (const c of this.ui.el.querySelectorAll('canvas[data-body]')) {
const b = c.dataset.body, f = this.files.get(b) || this.fetch(b);
if (f.img) this.draw(c, f.img);
else f.then((i) => { if (!c.isConnected) return; if (i) { this.draw(c, i); if (!still()) c.animate([{ opacity: 0 }, { opacity: 1 }], 160); } else c.outerHTML = ART.carSide(BODIES[b], c.dataset.paint, 'carside', 'sr' + b + c.dataset.paint.slice(1)); });
}
}
fetch(b) {
const i = new Image(); i.src = stamped(`art/cars/shop/${b}.webp`);
const f = i.decode().then(() => (f.img = i)).catch(() => { this.files.delete(b); return null; }); this.files.set(b, f); return f;
}
draw(c, i) {
const x = c.getContext('2d'), op = (o) => { x.globalCompositeOperation = o; }; x.clearRect(0, 0, W, H);
if (c.dataset.dark) { x.fillStyle = '#2a1b4e'; x.fillRect(0, 0, W, H); op('lighter'); x.globalAlpha = 0.6; x.drawImage(i, 0, 0, W, H, 0, 0, W, H); x.globalAlpha = 1; op('multiply'); x.fillStyle = '#a896ea'; x.fillRect(0, 0, W, H); }
else { x.drawImage(i, 0, H, W, H, 0, 0, W, H); op('multiply'); x.fillStyle = c.dataset.paint; x.fillRect(0, 0, W, H); op('lighter'); x.drawImage(i, 0, 0, W, H, 0, 0, W, H); }
op('destination-in'); x.drawImage(i, 0, 0, W, H, 0, 0, W, H); op('source-over');
}
card(p, c, pic, s) {
const r = s.mine ? G.rating(p, c.id) : c.rating[0], can = p.credits >= c.price, me = G.rating(p);
const act = s.cur ? `<span class="maxed">${s.ask ? 'DRIVE ' + carById(G.nextDrive(p, c.id)).name : 'DRIVING'}</span>`
: s.mine ? `<button class="btn small cyan" data-act="drivecar" data-car="${c.id}" data-stay="1">Drive</button>`
: s.gated ? `<span class="num">${fmt(c.price)}</span>${this.on.cars ? '' : `<span class="btn small lockchip">${levelLock(G.carLevel(c.id))}</span>`}`
: `<span class="num">${fmt(c.price)}</span><button class="btn small ${can ? 'primary' : ''}" data-act="buycar" data-car="${c.id}" ${can ? '' : 'disabled'}>${can ? 'Buy' : '−' + fmt(c.price - p.credits)}</button>`;
return `<div class="carcard sd tappable ${s.cur ? 'cur' : ''} ${s.mine ? '' : 'locked'} ${s.gated ? 'gate' : ''} ${s.view ? 'view' : ''}" data-act="view" data-car="${c.id}">${pic}
      <div class="sdt"><div class="sdn">${ART.title(c.name)}${c.prize ? '<span class="chip one">ONE OF ONE</span>' : c.handling ? `<span class="chip hand">${c.handling}</span>` : ''}</div>
        <div class="sdr" role="img" aria-label="Rating ${r}, up to ${c.rating[1]}"><b class="num">${r}</b><span class="rbar"><i style="left:${r}%;width:${Math.max(1.5, c.rating[1] - r)}%"></i><u style="left:${me}%"></u></span><b class="num max">${c.rating[1]}</b></div></div>
      <div class="price">${act}</div></div>`;
}
sell(p, id, ask, fresh) { return G.canSell(p, id) && !fresh ? `<button class="btn small sell ${ask ? 'primary' : ''}" data-act="sellcar" data-car="${id}">${ask ? 'Sure?' : 'Sell'} <b class="num">${fmt(G.saleValue(p, id))}</b></button>` : ''; }
cam(cam, W, H, left, y0, top, dt) {
if (!this.on.clear) return;
const g = this.g, c = g.stage, M = g.carMesh, f = document.querySelector('.gfoot'), now = performance.now(), opened = !this.at || now - this.when > 400, y1 = (f ? f.getBoundingClientRect().top - top : H) - 4, v = this._v ||= new THREE.Vector3();
if (this.body !== M.bodyId) { this.body = M.bodyId; const T = M.hat && M.hat.visible ? TALL.hat : TALL.bare; this.high = this.crown(M).map((x, i) => Math.max(x, T[i])); }
if (opened || this.vh !== H || y0 > this.y0 || y0 < this.y0 - H * 0.04) { this.y0 = y0 + (H < 500 ? 1 : H * 0.013); this.vh = H; } y0 = this.y0;
const [hy, hr] = this.high, R = Math.max(LONG, Math.hypot(M.B.L, M.B.W) / 2) * 0.97, r0 = Math.hypot(cam.position.x - c.x, cam.position.z - c.z), up = cam.position.y - c.y - r0 * 0.06, ux = (cam.position.x - c.x) / r0, uz = (cam.position.z - c.z) / r0;
const stand = (r) => { cam.position.set(c.x + ux * r, c.y + up + r * 0.06, c.z + uz * r); cam.lookAt(c.x, c.y + 0.55, c.z); cam.setViewOffset(W, H, 0, 0, W, H); cam.updateMatrixWorld();
let l = 1e9, t = 1e9, rt = -1e9, b = -1e9; const at = (rr, y) => { for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; v.set(c.x + Math.sin(a) * rr, c.y + y, c.z + Math.cos(a) * rr).project(cam); const px = (v.x + 1) / 2 * W, py = (1 - v.y) / 2 * H; l = Math.min(l, px); rt = Math.max(rt, px); t = Math.min(t, py); b = Math.max(b, py); } };
at(R, 0.02); at(R, 0.7); at(hr, hy); return { w: rt - l, t, b }; };
let r = r0, s = stand(r); const w = left - 10, h = Math.max(60, y1 - y0);
for (let i = 0; i < 4; i++) { const k = Math.max(s.w / w, (s.b - s.t) / h); if (k <= 1.004) break; r = Math.min(15.5, r * k); s = stand(r); }
if (document.documentElement.classList.contains('short')) this.numbers(cam, W, left, v);
const want = s.b - s.t > h ? y0 - s.t : s.t < y0 ? y0 - s.t : s.b > y1 ? y1 - s.b : 0;
if (opened) this.at = { r, dy: want };
this.when = now; const k = Math.min(1, dt * 6), A = this.at; A.r += (r - A.r) * k; A.dy += (want - A.dy) * k;
stand(A.r); cam.setViewOffset(W, H, Math.round(W / 2 - left / 2), -Math.round(A.dy), W, H); cam.updateMatrixWorld();
}
numbers(cam, W, left, v) {
const i = document.querySelector('.ginfo'); if (!i) return;
let l = 0; for (let e = i; e && e !== this.ui.el; e = e.offsetParent) l += e.offsetLeft;
const q = this.g.room.at(NAME_BOARD.x - NAME_BOARD.w / 2, NAME_BOARD.y, ROOM.zb, v).project(cam), x = (q.x + 1) / 2 * W - Math.round(W / 2 - left / 2), w = Math.min(400, Math.floor(x - l - 5)), to = w >= 246 ? w + 'px' : '';
if (to === this.wide) return;
this.wide = to; const S = this.ui.el.style; if (to) { S.setProperty('--infow', to); S.removeProperty('--infoa'); } else { S.removeProperty('--infow'); S.setProperty('--infoa', 1); }
}
crown(M) {
let y = 0, r = 0; if (!M.hat || !M.hat.visible) return [M.S.topAt((M.B.cabin.roofF + M.B.cabin.roofR) / 2, 0) + 0.03, 0.9];
M.hat.updateWorldMatrix(true, true); const v = new THREE.Vector3(), o = M.group.position;
M.hat.traverse((m) => { const P = m.geometry && m.geometry.attributes.position; if (P) for (let i = 0; i < P.count; i += 3) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); y = Math.max(y, v.y - o.y); r = Math.max(r, Math.hypot(v.x - o.x, v.z - o.z)); } });
return [y + 0.03, r];
}
foot() { const k = this.g.progress.car + this.ui.tuneTab; if (this.key !== k || this.base !== this.ui.tuneBase) { this.key = k; this.base = this.ui.tuneBase; this.picks = []; this.fresh = true; } return `<button class="tcards" data-act="treads" aria-label="All the figures">${this.cards()}</button>`; }
rank() {
const now = this.ui.reads || {}, base = this.ui.tuneBase.reads;
const L = TF.readsFor(this.ui.tuneTab).map((f) => ({ f, d: this.moved(f, now, base) })).filter((x) => x.d).map((x) => Object.assign(x, { good: x.d * x.f.good > 0, k: Math.abs(x.d) / WORDS[x.f.id][2] })).filter((x) => x.k > 0.06).sort((a, b) => b.k - a.k);
const top = L.slice(0, 3), bad = L.find((x) => !x.good); if (bad && !top.includes(bad)) top[2] = bad;
return top.sort((a, b) => b.good - a.good || b.k - a.k).map((x) => x.f.id);
}
moved(f, now, base) { const v = now[f.id], b = base[f.id]; return v == null || b == null ? 0 : +(Number(v.toFixed(f.dp)) - Number(b.toFixed(f.dp))).toFixed(f.dp); }
cards() {
const p = this.g.progress, st = G.carState(p); if (this.all) return `<span class="treads">${this.ui.readsHtml()}</span>`;
const tuned = SETUP.some((k) => st.setup[k.id] && G.setupRange(st, p.car, k));
if (!tuned || !this.picks.length) return tuned && this.fresh ? '' : `<span class="tcs">${ART.title(tuned ? 'FEELS STOCK' : 'STOCK SETUP', '', 'lilac')}</span>`;
const now = this.ui.reads || {}, base = this.ui.tuneBase.reads;
return TF.readsFor(this.ui.tuneTab).filter((f) => this.picks.includes(f.id)).sort((a, b) => this.picks.indexOf(a.id) - this.picks.indexOf(b.id)).map((f) => {
const d = this.moved(f, now, base), good = d * f.good > 0, w = WORDS[f.id];
return `<span class="tc ${d ? (good ? 'up' : 'down') : ''}" data-f="${f.id}"><i>${w[d && !good ? 1 : 0]}</i><b class="num"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2L18 13H13V18H7V13H2Z" fill="currentColor"/></svg>${Math.abs(figOf(f, d)).toFixed(f.dp)}<small>${unitOf(f)}</small></b></span>`;
}).join('');
}
show(rank) {
if (rank || !this.picks.length) this.picks = this.rank(); else for (const id of this.rank()) if (this.picks.length < 3 && !this.picks.includes(id)) this.picks.push(id);
const e = this.ui.el.querySelector('.tcards'); if (e) { const h = this.cards(); if (e._h !== h) { e.innerHTML = e._h = h; } }
}
reads(slid) {
const ui = this.ui; if (slid) { this.thumb = true; if (this.running) { this.again = true; return; } }
const token = (ui.tuneTok = (ui.tuneTok || 0) + 1), T = G.tuneFor(this.g.progress), base = ui.tuneBase, jobs = [], got = {}; this.running = true; this.again = false; if (!slid) this.thumb = false;
if (slid) jobs.push(() => { const el = ui.el.querySelector('.gbars'); if (el) el.outerHTML = ui.tuneBars(); });
const work = (f, tune, put) => (f.steps ? f.steps(tune) : [() => f.of(tune)]).forEach((run, i, all) => jobs.push(() => { const v = run(); if (i === all.length - 1) put(v); }));
for (const f of TF.readsFor(ui.tuneTab)) { if (base.reads[f.id] == null) work(f, base.T, (v) => { base.reads[f.id] = v; }); work(f, T, (v) => { got[f.id] = v; }); }
const step = () => {
if (token !== ui.tuneTok || ui.name !== 'tuning') { if (token === ui.tuneTok) this.running = false; return; }
const t0 = performance.now(); while (jobs.length && performance.now() - t0 < 5) jobs.shift()();
if (jobs.length) { requestAnimationFrame(step); return; }
ui.reads = got; this.running = this.fresh = false; this.show(!this.thumb); if (this.again) { const t = this.thumb; this.reads(true); this.thumb = t; }
};
requestAnimationFrame(step);
}
swatch(c, o, car, paint) {
const s = (d) => `<svg viewBox="0 0 44 44" aria-hidden="true">${d}</svg>`, u = 'q' + c.id + o.id, B = BODIES[bodyOf(car.id)];
if (c.id === 'paint') return s(panel(o.value || car.paint, u));
if (c.id === 'rims') return s(rim(o.value === 'spoke' ? B.rims : o.value === 'mesh' ? { style: 'mesh', col: '#e2b04a', cap: '#8a6420', lip: '#f4d37a' } : { style: 'dish', col: '#d3d8e4', cap: '#8a90a0', lip: '#f4f6fb', dish: 1 }, u));
if (c.id === 'smoke') return s(puff(o.value, u));
if (c.id === 'glow') return s(sill(o.value, u));
return s(o.value === 'stripes' ? hood(paint, u) : flank(paint, u, o.value));
}
}
const WORDS = {
top: ['TOP SPEED', 'TOP SPEED', 3.5], acc: ['MORE PULL', 'LESS PULL', 0.2], regain: ['PICKS UP', 'BOGS DOWN', 0.07], brk: ['STOPS SHORT', 'STOPS LONG', 0.6],
stop60: ['LIGHT PEDAL', 'HEAVY PEDAL', 4], bturn: ['BRAKE TURN', 'PLOWS ON', 8], trail: ['TRAILS IN', 'RUNS WIDE', 1], tail: ['TAIL STAYS', 'TAIL WAGS', 1.5],
slide: ['SLIDE SPEED', 'SLIDE SPEED', 0.6], angle: ['BIG ANGLE', 'LESS ANGLE', 1.5], turn: ['TURNS IN', 'TURNS LATE', 0.5], flick: ['FLICKS FAST', 'FLICKS SLOW', 0.08],
hold: ['HANGS OUT', 'LETS GO', 0.15], wander: ['RUNS TRUE', 'TWITCHY', 0.2],
};
const mixc = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const sheen = (c, u) => `<defs><linearGradient id="${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mixc(c, '#ffffff', 0.5)}"/><stop offset="0.4" stop-color="${c}"/><stop offset="0.52" stop-color="${mixc(c, '#05020c', 0.42)}"/><stop offset="1" stop-color="${mixc(c, '#ff7ad1', 0.16)}"/></linearGradient></defs>`;
const panel = (c, u) => `${sheen(c, u)}<path d="M0 0H44V44H0Z" fill="url(#${u})"/><path d="M0 0H44V8C30 7 14 10 0 17Z" fill="#fff" opacity="0.5"/><path d="M0 24C14 19 30 18 44 21" fill="none" stroke="#fff" stroke-width="1" opacity="0.55"/><path d="M8 30h.1M15 35h.1M23 28h.1M30 34h.1M37 29h.1M12 40h.1M27 40h.1M35 39h.1" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity="0.65"/>`;
function rim(R, u) {
const N = { five: 5, fived: 5, six: 6, multi: 15, turbine: 18, mesh: 14, dish: 6 }[R.style] || 5, deep = R.dish || R.style === 'dish', rr = deep ? 11.5 : 15, sp = [], col = mixc(R.col, '#ffffff', 0.12), P = (r, a) => (22 + Math.sin(a) * r).toFixed(1) + ' ' + (22 - Math.cos(a) * r).toFixed(1);
for (let k = 0; k < N; k++) { const a = k / N * 6.2832, tw = R.style === 'mesh' ? (k % 2 ? 0.5 : -0.5) : R.style === 'turbine' ? 0.8 : R.style === 'fived' ? 0.24 : R.style === 'multi' ? 0.12 : 0; sp.push(`M${P(3, a)}L${P(rr, a + tw)}`); }
return `<defs><linearGradient id="${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="0.45" stop-color="${R.lip || R.col}"/><stop offset="1" stop-color="${mixc(R.lip || R.col, '#120722', 0.55)}"/></linearGradient></defs><circle cx="22" cy="22" r="20.5" fill="#15111f" stroke="#3a3350"/><circle cx="22" cy="22" r="16.4" fill="${deep ? `url(#${u})` : '#0c0818'}" stroke="url(#${u})" stroke-width="2.2"/>${deep ? '<circle cx="22" cy="22" r="11.8" fill="#0c0818"/>' : ''}<circle cx="22" cy="22" r="8.5" fill="none" stroke="#4b4662" stroke-width="3"/>
    <path d="${sp.join('')}" stroke="${mixc(R.col, '#120722', 0.5)}" stroke-width="${{ five: 6, fived: 5.4, six: 5.2, dish: 4.6 }[R.style] || 2.3}" transform="translate(0.7 0.9)"/><path d="${sp.join('')}" stroke="${col}" stroke-width="${{ five: 5, fived: 4.4, six: 4.2, dish: 3.6 }[R.style] || 1.5}"/><circle cx="22" cy="22" r="4" fill="${col}"/><circle cx="22" cy="22" r="2.2" fill="${R.cap}"/>`;
}
const puff = (c, u) => `<defs><radialGradient id="${u}" cx="0.4" cy="0.3" r="0.75"><stop offset="0" stop-color="#fff"/><stop offset="0.45" stop-color="${mixc(c, '#ffffff', 0.25)}"/><stop offset="1" stop-color="${mixc(c, '#1a0c33', 0.45)}"/></radialGradient></defs><path d="M0 0H44V44H0Z" fill="#160b2b"/><path d="M0 38H44V44H0Z" fill="#0b0518"/>
    <circle cx="38" cy="29" r="10" fill="#0a0612" stroke="#3a3350" stroke-width="1.5"/><g fill="url(#${u})"><circle cx="31" cy="34" r="6" opacity="0.95"/><circle cx="24" cy="29" r="9" opacity="0.95"/><circle cx="10" cy="17" r="8.5" opacity="0.8"/><circle cx="19" cy="17" r="9" opacity="0.92"/><circle cx="13" cy="28" r="10"/></g>`;
const sill = (c, u) => `<defs><radialGradient id="${u}" cx="0.5" cy="0" r="1"><stop offset="0" stop-color="${c || '#2a1f45'}"/><stop offset="1" stop-color="${c || '#2a1f45'}" stop-opacity="0"/></radialGradient></defs><path d="M0 0H44V44H0Z" fill="#0d0620"/><path d="M0 21H44V44H0Z" fill="url(#${u})"${c ? '' : ' opacity="0.5"'}/>
    <g transform="translate(0 -7)"><path d="M0 8L30 6L44 11V27H0Z" fill="#2b2144"/><path d="M0 8L30 6L44 11" fill="none" stroke="#6a5a98" stroke-width="1.4"/><circle cx="25" cy="25" r="10.5" fill="#0d0620"/><circle cx="25" cy="25" r="8.6" fill="#15111f" stroke="#3a3350" stroke-width="1.6"/><circle cx="25" cy="25" r="4.6" fill="#8f86ad"/><circle cx="25" cy="25" r="1.6" fill="#15111f"/>${c ? `<path d="M0 27.6H14M36 27.6H44" stroke="#fff" stroke-width="1.6" opacity="0.85"/><path d="M0 28.6H14M36 28.6H44" stroke="${c}" stroke-width="2.6"/>` : ''}</g>`;
const hood = (c, u) => `${sheen(c, u)}<path d="M0 0H44V44H0Z" fill="#160b2b"/><path d="M8 0H36L44 34V44H0V34Z" fill="url(#${u})"/><path d="M16.6 0H20.6L18.6 44H11.6ZM23.4 0H27.4L32.4 44H25.4Z" fill="#fff"/><path d="M0 35Q22 29 44 35" fill="none" stroke="#05020c" stroke-width="1.2" opacity="0.7"/>`;
const flank = (c, u, on) => `${sheen(c, u)}<path d="M0 0H44V44H0Z" fill="#160b2b"/><path d="M0 9L28 7L44 12V34H0Z" fill="url(#${u})"/><path d="M13 9V33" stroke="#05020c" stroke-width="1" opacity="0.6"/>${on ? '<path d="M-2 21.6L42 16.4V21.4L-2 23Z" fill="#fff"/>' : ''}<circle cx="28" cy="34" r="10" fill="#0d0620"/><circle cx="28" cy="34" r="8.2" fill="#15111f" stroke="#3a3350" stroke-width="1.6"/><circle cx="28" cy="34" r="4.4" fill="#8f86ad"/>`;

