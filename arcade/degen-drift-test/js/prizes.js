
import { VERSION } from './config.js?v=1.4.2-smooth1';
import * as G from './garage.js?v=1.4.2-smooth1';
import * as ART from './art.js?v=1.4.2-smooth1';
import * as EM from './emblems.js?v=1.4.2-smooth1';
import * as CB from './classbadges.js?v=1.4.2-smooth1';
import { carById, bodyOf } from './data/cars.js?v=1.4.2-smooth1';
import { RULES } from './duel/duel.js?v=1.4.2-smooth1';
import { SLIP, foeName } from './duel/slipsui.js?v=1.4.2-smooth1';
const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), fmt = (n) => Math.round(Math.abs(n)).toLocaleString('en-US');
const signed = (n) => (n < 0 ? '−' : '+') + fmt(n), out3 = (k) => 1 - Math.pow(1 - k, 3), smooth = (k) => k * k * (3 - 2 * k);
const texts = {};
const carText = (id) => { const b = bodyOf(id); return (texts[b] ||= fetch(`art/cars/car-${b}.svg?v=${VERSION}`).then((r) => { if (!r.ok) throw new Error('car art'); return r.text(); }).catch((e) => { delete texts[b]; throw e; })); };
function lifted(hex) { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), l = Math.max(...c), k = 46; return l >= k ? hex : '#' + c.map((v) => Math.round(v + (k - l) * (0.86 + 0.14 * v / Math.max(1, l))).toString(16).padStart(2, '0')).join(''); }
export async function carArt(id, { paint, bare = false } = {}) {
let t = await carText(id); const m = t.match(/id="ddPaint-[^>]*>\s*<stop offset="0" stop-color="(#[0-9a-fA-F]{6})"/), name = carById(id).name;
if (m && paint && /^#[0-9a-f]{6}$/i.test(paint)) t = t.split(m[1]).join(lifted(paint));
const at = t.lastIndexOf('<g transform="translate('), end = t.lastIndexOf('</g>');
if (bare) {
const plate = t.indexOf('<rect x="1.5"'), body = t.indexOf('<path', t.indexOf('<ellipse', plate));
if (plate > 0 && body > plate && at > body) t = t.slice(0, plate) + t.slice(body, at) + t.slice(end + 4);
return t.replace(/viewBox="[^"]*"/, 'viewBox="10 24 220 74"');
}
if (at > 0 && end > at) { const L = ART.letters(name, 2.8), s = Math.min(1.55, 200 / L.w); t = t.slice(0, at) + t.slice(at, end).replace(/translate\([^)]*\) scale\([^)]*\)/, `translate(${(121 - L.w * s / 2).toFixed(2)} ${(105.5 + (1.55 - s) * 5).toFixed(2)}) scale(${s.toFixed(3)})`).replace(/ d="[^"]*"/g, ` d="${L.d}"`) + t.slice(end); }
return t;
}
export const slipSvg = () => SLIP(48).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
const WAY = (led) => { const a = (x, c) => `<path d="M${x} 3l5 5-5 5" stroke="${c}"/>`; return `<svg class="dbway" viewBox="0 0 22 16" role="img" aria-label="${led ? 'You led' : 'You chased'}"><g fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${led ? a(4, 'var(--pink)') + a(13, 'var(--cyan)') : a(4, 'var(--cyan)') + a(13, 'var(--pink)')}</g></svg>`; };
const RING = `<svg class="dbend" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" stroke-width="3.4"/><text x="16" y="22" text-anchor="middle" font-size="17" font-weight="900" font-style="italic" fill="#fff">${RULES.chase ? RULES.chase.hold || 5 : 5}</text></svg>`;
const FLAG = '<svg class="dbend" viewBox="0 0 32 32" aria-hidden="true"><path d="M7 4v25" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><path d="M9 5h18l-4 6 4 6H9z" fill="currentColor"/></svg>';
const HIT = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 .8l1.7 4 4-1.8-1.6 4.2 3.4 2-4 1 .6 4.3L8 12l-3.6 2.7.2-4.4-4-.9 3.2-2.3L2.2 3l4.2 1.7z" fill="currentColor"/></svg>';
export function rowsOf(legs, v = null) {
const rows = legs.map((L, i) => ({ lab: i === 2 ? 'DECIDER' : 'LEG ' + (i + 1), led: L.playerLeads, score: L.score, pen: L.pen }));
if (v && v.outright) rows.push({ big: 1, end: v.chased ? 'chase' : 'clear', lab: v.chased ? 'PASSED' : 'CLEAR', score: v.won ? 1 : -1 });
else if (legs.length === 3) rows[2].big = 1;
else if (legs.length === 2) { const t = legs[0].score + legs[1].score; rows.push({ big: 1, lab: 'TOTAL', score: t, tie: !v }); }
return rows;
}
export function barsHtml(D, rows, rec = null) {
return `<div class="dbars"><div class="dbhead">${rec ? `<b class="num dbrec">${rec.won}-${rec.lost}</b>` : ''}<span class="dby">YOU</span>${foeName(D.foe ? { id: D.foe, who: D.who } : D, 'dbfoe')}</div>${rows.map((r) => `<div class="dbrow ${r.big ? 'big' : ''} ${r.score < 0 ? 'theirs' : 'mine'}${r.tie ? ' tie' : ''}" data-score="${r.score}"${r.end ? ` data-end="${r.end}"` : ''}>
    <span class="dblab">${r.lab}</span><span class="dbic">${r.led == null ? '' : WAY(r.led)}</span><span class="dbal"><i class="dfill"></i><b class="dmid"></b><i class="dknot"></i></span>
    <b class="num dbn">${r.end ? (r.end === 'chase' ? RING : FLAG) + (r.end === 'chase' ? '<small>S</small>' : `${RULES.clear.m}<small>M</small>`) : signed(r.score)}</b>${r.pen ? `<span class="dbpen">${HIT}−${fmt(r.pen)}</span>` : ''}</div>`).join('')}</div>`;
}
const ROW = 520, GAP = 130, BIG = 760;
export const barsTime = (rows, at) => (still() ? 0 : at + rows.reduce((a, r) => a + (r.big ? BIG : ROW) + GAP, 0) - GAP);
export function runBars(ui, root, at, landed) {
const g = ui.g, rows = [...root.querySelectorAll('.dbrow')], scale = RULES.pts * 15 * ((g.track && g.track.length) || 2200) / 22;
const put = (el, k) => {
const s = Number(el.dataset.score), big = el.classList.contains('big'), pull = el.dataset.end ? Math.sign(s) : Math.sign(s) * Math.max(0.05, Math.tanh(Math.abs(s) / scale));
const e = k < 1 && big ? out3(k) + Math.sin(k * Math.PI) * 0.06 : out3(k), p = 50 - 46 * pull * e;
const f = el.querySelector('.dfill'); f.style.left = Math.min(50, p) + '%'; f.style.width = Math.abs(50 - p) + '%'; el.querySelector('.dknot').style.left = p + '%';
if (!el.dataset.end) el.querySelector('.dbn').textContent = signed(s * out3(k));
};
const end = () => { const b = rows[rows.length - 1]; if (b && b.classList.contains('big')) b.classList.add('hit'); if (landed) landed(); };
if (still()) { for (const el of rows) { el.classList.add('on'); put(el, 1); } end(); return; }
for (const el of rows) put(el, 0);
let over = false; ui.barsEnd = () => { if (over) return; over = true; for (const el of rows) { el.classList.add('on'); put(el, 1); } end(); };
const t0 = performance.now(); let i = 0, from = at;
const tick = (now) => {
if (over || !root.isConnected || !rows[i]) return;
const el = rows[i], ms = el.classList.contains('big') ? BIG : ROW, k = clamp((now - t0 - from) / ms);
if (now - t0 >= from && !el.classList.contains('on')) { el.classList.add('on'); g.sound.ui('tally', i * 2); }
put(el, k);
if (k >= 1) { from += ms + GAP; if (++i >= rows.length) { over = true; end(); return; } }
requestAnimationFrame(tick);
};
requestAnimationFrame(tick);
}
const FRAME = 'M37 7H1163L1193 37V383L1163 413H37L7 383V37Z', FRAME2 = 'M41 17H1159L1183 41V379L1159 403H41L17 379V41Z';
let uid = 0;
export async function carIn(ui, id) {
const c = carById(id), svg = await carArt(id, { paint: G.looksOf(ui.g.progress, id).paint, bare: true }).catch(() => null), cc = CB.colour(c.type), u = 'ci' + (++uid);
const lines = [[70, 3, 0], [104, 6, 1], [146, 3, 2], [196, 9, 0], [232, 4, 1], [270, 6, 2], [312, 3, 1]].map(([y, h, d]) => `<rect class="cist d${d}" x="0" y="${y}" width="1200" height="${h}" fill="${d === 1 ? '#fff' : cc}" opacity="${d === 1 ? 0.35 : 0.6}"/>`).join('');
const bg = `<svg class="cibg" viewBox="0 0 1200 420" aria-hidden="true"><defs><clipPath id="${u}f"><path d="${FRAME}"/></clipPath><linearGradient id="${u}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a0418"/><stop offset="0.75" stop-color="#1d0c3a"/><stop offset="1" stop-color="#12071f"/></linearGradient><radialGradient id="${u}g"><stop offset="0" stop-color="${cc}" stop-opacity="0.75"/><stop offset="1" stop-color="${cc}" stop-opacity="0"/></radialGradient><linearGradient id="${u}n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9b0"/><stop offset="0.55" stop-color="#ff9a5c"/><stop offset="1" stop-color="${cc}"/></linearGradient><clipPath id="${u}c"><path d="M500 40H1120V206H500ZM500 214H1120V240H500ZM500 251H1120V274H500ZM500 288H1120V306H500ZM500 322H1120V344H500Z"/></clipPath><linearGradient id="${u}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cc}" stop-opacity="0.5"/><stop offset="1" stop-color="${cc}" stop-opacity="0"/></linearGradient></defs>
    <g clip-path="url(#${u}f)"><rect width="1200" height="420" fill="url(#${u}s)"/><ellipse cx="800" cy="230" rx="520" ry="230" fill="url(#${u}g)"/>
    <circle cx="770" cy="250" r="190" fill="url(#${u}n)" opacity="0.9" clip-path="url(#${u}c)"/>${lines}
    <rect y="346" width="1200" height="74" fill="#0a0516"/><rect y="346" width="1200" height="74" fill="url(#${u}r)"/><path d="${[-900, -500, -220, 0, 180, 340, 480, 610, 740, 870, 1000, 1140, 1300, 1480, 1700, 1980, 2380].map((x) => `M${(770 + (x - 770) * 0.42).toFixed(0)} 346L${x} 420`).join('')}M0 362H1200M0 385H1200" stroke="${cc}" stroke-width="2" opacity="0.35"/><rect y="344" width="1200" height="4" fill="${cc}"/><rect class="cish" x="560" y="318" width="450" height="28" fill="#0a0418"/><ellipse class="cish" cx="786" cy="352" rx="370" ry="9" fill="#05020c" opacity="0.85"/></g>
    <path d="${FRAME}" fill="none" stroke="${cc}" stroke-width="8"/><path d="${FRAME2}" fill="none" stroke="#fff" stroke-width="1.5" opacity="0.5"/></svg>`;
return `<div class="cibox" style="--cc:${cc}">${bg}<div class="cilane"><button class="cicar" data-act="unlock" data-kind="car" data-id="${id}" aria-label="${c.name}, car shop">${svg ? `<img src="data:image/svg+xml,${encodeURIComponent(svg)}" alt="" draggable="false">` : ART.carSide(c, c.paint, 'carside', u)}</button></div>
    <div class="ciw">${ART.title(c.name, 'cin')}${ART.title('UNLOCKED', 'ciu', 'gold')}<div class="cib">${CB.badge(c.type, 38)}<span class="ciprice"><b class="num">${fmt(c.price)}</b><small>CREDITS</small></span></div></div></div>`;
}
export const KEY = (px = 26) => `<svg class="keyic" viewBox="0 0 32 20" width="${px}" height="${Math.round(px * 0.625)}" aria-hidden="true"><path d="M9 2a8 8 0 1 0 7.5 10.6H19l2.4 2.4 2.4-2.4 2.4 2.4L31 10l-2.6-2.7H16.5A8 8 0 0 0 9 2zM7 7.4a2.6 2.6 0 1 1 0 5.2 2.6 2.6 0 0 1 0-5.2z" fill="currentColor" fill-rule="evenodd"/></svg>`;
const LEN = 3.5, IN = 3.0;
export class Reveal {
constructor(g, id) {
this.g = g; this.id = id; this.t = 0; this.still = still(); this.psi = g.stage.psi; this.coat = this.still ? 1 : 0.15; this.done = new Promise((r) => { this.ok = r; });
const ui = g.ui, c = carById(id); this.el = ui.el; this.at = [];
this.el.classList.add('keysin');
this.el.insertAdjacentHTML('beforeend', `<div class="keysov${this.still ? ' now' : ''}" role="status"><div class="keysw"><div class="keyst">${SLIP(40)}${ART.title(c.prize ? 'ONE OF ONE' : 'YOURS NOW', 'keys1', 'gold2')}</div>${ART.title(c.name, 'keysn', 'chrome')}</div></div>`);
this.ov = this.el.lastElementChild;
if (!this.still) g.roomSigns();
if (!this.still) this.keep = g.room.mats.concat(g.room.softMat || []).filter((m) => m.color).map((m) => [m, m.color.clone()]);
this.hat = []; if (!this.still && g.carMesh.hat) g.carMesh.hat.traverse((o) => { if (o.material && o.material.color && !this.hat.some((h) => h[0] === o.material)) this.hat.push([o.material, o.material.color.clone()]); });
this.sheen = g.room.sheenMat.uniforms.k.value;
this.skip = (e) => { if (e.type === 'keydown' && /^(Shift|Control|Alt|Meta|Tab|F\d+)$/.test(e.key)) return; e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); if (this.t > 0.25) { this.end(); if (e.type === 'pointerdown') this.g.ui.holdT = [performance.now(), 450]; } };
for (const k of ['pointerdown', 'keydown']) addEventListener(k, this.skip, true);
this.beats = this.still ? [[0, 'levelup']] : [[0.02, 'link'], [0.85, 'zone'], [1.75, 'stamp'], [1.82, 'levelup']];
}
turn(dt) {
if (this.over) return; if (this.g.state !== 'garage') { this.end(); return; }
this.t += Math.min(dt, 0.05); const t = this.t;
while (this.beats.length && t >= this.beats[0][0]) this.g.sound.ui(this.beats.shift()[1]);
if (t >= 1.7) this.ov.classList.add('go');
if (t >= IN && !this.back) { this.back = true; this.el.classList.add('keysback'); this.el.classList.remove('keysin'); this.ov.classList.add('out'); }
{ const c = this.g.camera, s = this.g.stage, V = c.view, w = V ? (1 - smooth(clamp((t - (this.still ? 1.4 : IN)) / 0.5))) * clamp((V.fullWidth / V.fullHeight - 1.35) / 0.4) : 0; this.dim = this.g.room.mirror.on ? 1 : 1 - 0.6 * (1 - smooth(clamp((t - IN) / 0.5))); if (w > 0 && V && V.enabled) { const f = 1 + 0.3 * w, y0 = s.y + 0.55; c.position.set(s.x + (c.position.x - s.x) * f, y0 + (c.position.y - y0) * f, s.z + (c.position.z - s.z) * f); c.setViewOffset(V.fullWidth, V.fullHeight, V.offsetX, Math.round(V.offsetY + (V.fullHeight * 0.095 - V.offsetY) * w), V.width, V.height); c.updateMatrixWorld(); } }
if (this.still) { if (t >= 1.4 && !this.back) { this.back = true; this.el.classList.add('keysback'); this.el.classList.remove('keysin'); this.ov.classList.add('out'); } if (t >= 1.9) this.end(); return; }
const k = smooth(clamp((t - 0.35) / 2.25)), g = this.g; g.stage.psi = this.psi - Math.PI * (1 - k); g.room.place(1, 0, 0, g.stage.psi);
if (t >= LEN) this.end();
}
light() {
if (this.over || this.still) return;
const t = this.t, R = this.g.room, on = t < 0.85 ? 0 : t < 0.97 ? 1 : t < 1.2 ? 0.12 : 1;
const neon = on * (0.55 + 0.45 * clamp((t - 1.2) / 1)), room = 0.012 + (on ? 0.1 * on : 0) + 0.89 * smooth(clamp((t - 1.35) / 1.5)), car = 0.05 + 0.16 * clamp(t / 0.8) + 0.14 * on + 0.65 * smooth(clamp((t - 1.3) / 1.2));
const lit = new Set([R.tubeMat, R.haloMat, R.nameSign.tubeMat, R.nameSign.glowMat, R.discs[1].children[1].material]);
for (const [m, c] of this.keep) m.color.copy(c).multiplyScalar(lit.has(m) ? Math.max(neon, m === R.discs[1].children[1].material ? 0.3 : 0) : room);
R.sheenMat.uniforms.k.value = this.sheen * neon * this.dim;
this.coat = 0.12 + 0.88 * smooth(clamp((t - 0.85) / 1.5));
const M = this.g.carMesh; for (const m of M.tintables) m.color.multiplyScalar(car); M.uCar.tint.value.multiplyScalar(car);
for (const [m, c] of this.hat) m.color.copy(c).multiplyScalar(Math.min(1, car));
}
end() {
if (this.over) return; this.over = true; this.g.prize = null;
for (const k of ['pointerdown', 'keydown']) removeEventListener(k, this.skip, true);
if (this.keep) for (const [m, c] of this.keep.concat(this.hat)) m.color.copy(c);
this.g.room.sheenMat.uniforms.k.value = this.sheen; if (this.g.state === 'garage') this.g.stage.psi = this.psi;
this.el.classList.add('keysback'); this.el.classList.remove('keysin'); this.ov.classList.add('out'); const el = this.el, ov = this.ov; setTimeout(() => { ov.remove(); el.classList.remove('keysback'); }, 700);
this.ok();
}
}

