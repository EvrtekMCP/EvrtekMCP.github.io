
import { GAME_URL, VERSION, UI_FLAGS } from './config.js?v=1.4.2-smooth1';
import * as XM from './xmasart.js?v=1.4.2-smooth1';
import * as G from './garage.js?v=1.4.2-smooth1';
import { carById, bodyOf } from './data/cars.js?v=1.4.2-smooth1';
import { STAR_MAX } from './courses/index.js?v=1.4.2-smooth1';
import { rankSvg, PLATE } from './ranks.js?v=1.4.2-smooth1';
import { letters } from './art.js?v=1.4.2-smooth1';
import * as CB from './classbadges.js?v=1.4.2-smooth1';
import { sweep } from './sweep.js?v=1.4.2-smooth1';
const SLOTS = {
wide: { W: 1200, H: 630, art: 'art/share/share-1200x630.webp', tree: [1110, 454, 230], badge: [60, 176, 280, 250], level: [350, 222, 330, 72], stars: [350, 314, 300, 64], car: [590, 350, 560, 196], credit: [64, 566, 600, 30] },
tall: { W: 1080, H: 1920, art: 'art/share/share-1080x1920.webp', tree: [930, 1470, 300], badge: [250, 420, 580, 400], level: [190, 832, 700, 104], stars: [300, 952, 480, 92], car: [100, 1262, 880, 310], credit: [140, 1622, 800, 44] },
};
const stamp = (p) => `${p}?v=${VERSION}`;
export const STARS_ALL = STAR_MAX;
export function line(p) {
if (p.ach && p.ach.full) return `I 100%'d DEGEN DRIFT. All 100 achievements, all ${STARS_ALL} stars. Grip is for quitters. Your move:`;
const L = G.levelOf(p), S = G.starsOf(p);
return `I'm level ${L} in DEGEN DRIFT with ${S} of ${STARS_ALL} stars. Grip is for quitters. Your move:`;
}
const img = (src) => new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = () => no(new Error('image')); i.src = src; });
const svgImg = (text) => { const u = URL.createObjectURL(new Blob([text], { type: 'image/svg+xml' })); return img(u).finally(() => setTimeout(() => URL.revokeObjectURL(u), 1000)); };
const TONES = { gold2: ['#fffbe0', '#ffd36a', '#ffa83a'], pink: ['#ffe6f4', '#ff8cc8', '#ff3fa4'], hot: ['#fff3b0', '#ff8a5c', '#ff3fa4'], cyan: ['#f2ffff', '#7df6ff', '#36f2ff'], chrome: ['#ffffff', '#bff6ff', '#ffd1ec'] };
function lettered(ctx, text, [x, y, w, h], tone = 'chrome', centre = false) {
const L = letters(text, 2.5), s = Math.min(h / 12, w / (L.w + 4)), tw = L.w * s, x0 = centre ? x + (w - tw) / 2 : x;
ctx.save(); ctx.translate(x0 + s * 1.2, y + (h - 10 * s) / 2); ctx.scale(s, s); ctx.transform(1, 0, Math.tan(-12 * Math.PI / 180), 1, 0, 0);
const path = new Path2D(L.d), c = TONES[tone] || TONES.chrome, g = ctx.createLinearGradient(0, 0, 0, 10);
g.addColorStop(0, c[0]); g.addColorStop(0.5, c[1]); g.addColorStop(1, c[2]);
ctx.lineJoin = 'miter'; ctx.lineCap = 'square';
ctx.shadowColor = c[2]; ctx.shadowBlur = 14; ctx.strokeStyle = '#14072a'; ctx.lineWidth = 2.5; ctx.stroke(path);
ctx.shadowBlur = 0; ctx.strokeStyle = g; ctx.lineWidth = 1.6; ctx.stroke(path);
ctx.restore();
}
function star(ctx, cx, cy, r) {
ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.45 : r; ctx.lineTo(cx + q * Math.cos(a), cy + q * Math.sin(a)); } ctx.closePath();
const g = ctx.createLinearGradient(0, cy - r, 0, cy + r); g.addColorStop(0, '#fff3b0'); g.addColorStop(0.55, '#ffb347'); g.addColorStop(1, '#ff3fa4');
ctx.save(); ctx.shadowColor = '#ffb347'; ctx.shadowBlur = r * 0.6; ctx.fillStyle = g; ctx.fill(); ctx.restore(); ctx.lineWidth = r * 0.08; ctx.strokeStyle = '#fff3b0'; ctx.stroke();
}
function crown(ctx, cx, cy, r) {
ctx.beginPath(); for (const [x, y] of [[-0.95, 0.75], [-1.1, -0.45], [-0.5, 0.08], [0, -0.85], [0.5, 0.08], [1.1, -0.45], [0.95, 0.75]]) ctx.lineTo(cx + x * r, cy + y * r); ctx.closePath();
const g = ctx.createLinearGradient(0, cy - r, 0, cy + r); g.addColorStop(0, '#fff3b0'); g.addColorStop(0.55, '#ffb347'); g.addColorStop(1, '#ff3fa4');
ctx.save(); ctx.shadowColor = '#ffb347'; ctx.shadowBlur = r * 0.6; ctx.fillStyle = g; ctx.fill(); ctx.restore(); ctx.lineWidth = r * 0.08; ctx.strokeStyle = '#fff3b0'; ctx.stroke();
}
async function inked(im) {
try { const c = document.createElement('canvas'); c.width = 200; c.height = 180; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, 200, 180); const d = x.getImageData(0, 0, 200, 180).data; let a = 200, b = 0, e = 180, f = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 60) { const q = (i - 3) / 4, u = q % 200, v = (q - u) / 200; a = Math.min(a, u); b = Math.max(b, u); e = Math.min(e, v); f = Math.max(f, v); } return b > a ? { x: a, w: b - a + 1, y: e, h: f - e + 1 } : null; } catch (e) { return null; }
}
export async function card(p, tall) {
const S = tall ? SLOTS.tall : SLOTS.wide, L = G.levelOf(p), stars = G.starsOf(p), car = carById(p.car);
const cv = document.createElement('canvas'); cv.width = S.W; cv.height = S.H;
const ctx = cv.getContext('2d'); if (!ctx || typeof Path2D === 'undefined') return null;
const PZ = sweep('sharecar') ? await import('./prizes.js?v=1.4.2-smooth1').catch(() => null) : null, own = PZ ? await PZ.carArt(car.id, { paint: G.looksOf(p, car.id).paint }).catch(() => null) : null, slip = own && car.prize ? await svgImg(PZ.slipSvg()).catch(() => null) : null;
const [bg, badge, carArt, clsArt, carSvg] = await Promise.all([img(stamp(S.art)), svgImg(rankSvg(L)), (own ? svgImg(own) : img(stamp(`art/cars/car-${bodyOf(car.id)}.svg`))).catch(() => null), svgImg(CB.source('badge', car.type)).catch(() => null), UI_FLAGS.santaHat && own ? own : UI_FLAGS.santaHat ? fetch(stamp(`art/cars/car-${bodyOf(car.id)}.svg`)).then((r) => r.text()).catch(() => null) : null]);
ctx.drawImage(bg, 0, 0, S.W, S.H);
if (UI_FLAGS.xmasTrees) XM.tree(ctx, ...S.tree, L);
const [bx, by, bw, bh] = S.badge, A = PZ ? await inked(badge) : null; let k = Math.min(bh * 0.62 / PLATE.h, bw * 0.62 / PLATE.w), cx = bx + bw / 2, cy = by + bh / 2, dx = 0;
if (A) { const kw = bw / A.w, kh = (tall ? bh - 24 : 330) / A.h, small = Math.min(kw, kh) < k; k = Math.min(k, kw, kh); cx += (PLATE.x + PLATE.w / 2 - A.x - A.w / 2) * k; if (small && tall) cy = by + bh / 2 - 6 + (PLATE.y + PLATE.h / 2 - A.y - A.h / 2) * k; if (!tall) dx = Math.max(0, bx + bw / 2 + A.w * k / 2 + 18 - S.level[0]); }
ctx.drawImage(badge, cx - (PLATE.x + PLATE.w / 2) * k, cy - (PLATE.y + PLATE.h / 2) * k, 200 * k, 180 * k);
const [lx0, ly, lw0, lh] = S.level, lx = lx0 + dx, lw = lw0 - dx;
lettered(ctx, `LEVEL ${L}`, [lx, ly + lh * 0.1, lw, lh * 0.9], 'chrome', tall);
const [sx1, sy, sw, sh] = S.stars, sx = sx1 + dx, r = sh * 0.36, sx0 = tall ? sx + sw / 2 - sh * 1.6 : sx;
if (p.ach && p.ach.full) { crown(ctx, sx0 + r, sy + sh / 2 + sh * 0.1, r * 1.1); lettered(ctx, '100%', [sx0 + r * 2.9, sy + sh * 0.12, sw - r * 2.9, sh * 0.96], 'hot'); }
else { star(ctx, sx0 + r, sy + sh / 2 + sh * 0.12, r); lettered(ctx, `${stars}/${STARS_ALL}`, [sx0 + r * 2.4, sy + sh * 0.2, sw - r * 2.4, sh * 0.8], 'gold2'); }
if (carArt) { const [cx0, cy0, cw, ch] = S.car, q = Math.min(cw / 240, ch / 132), ax = cx0 + (cw - 240 * q) / 2, ay = cy0 + (ch - 132 * q) / 2; ctx.drawImage(carArt, ax, ay, 240 * q, 132 * q);
if (carSvg) { const [rx, ry, rw] = XM.roofOf(carSvg); XM.hat(ctx, ax + rx * q, ay + (ry + 2.5) * q, Math.min(Math.max(rw * 1.25, 42), 58) * q, { tilt: 0.06, flop: -1 }); }
if (slip) { const h = 28 * q; ctx.save(); ctx.shadowColor = '#ff3fa4'; ctx.shadowBlur = 10 * q; ctx.drawImage(slip, ax + 9 * q, ay + 99 * q, h, h); ctx.restore(); }
if (clsArt) { const h = Math.round(132 * q * 0.2), w = CB.widthFor('badge', car.type, h); ctx.drawImage(clsArt, cx0 + (cw + 240 * q) / 2 - w - 10 * q, cy0 + (ch - 132 * q) / 2 + 8 * q, w, h); } }
lettered(ctx, 'REIMERTEK STUDIOS  ' + GAME_URL.replace(/^https:\/\//, '').replace(/\/$/, ''), S.credit, 'cyan', tall);
const blob = await new Promise((ok) => { try { cv.toBlob(ok, 'image/png'); } catch (e) { ok(null); } });
return blob ? new File([blob], `degen-drift-level-${L}.png`, { type: 'image/png' }) : null;
}
export class Share {
constructor(ui) { this.ui = ui; this.key = ''; this.file = null; this.busy = null; }
tall() { try { return !!(this.ui.g.input && this.ui.g.input.touch); } catch (e) { return false; } }
prepare(p) {
const key = [G.levelOf(p), G.starsOf(p), p.car, sweep('sharecar') ? G.looksOf(p, p.car).paint : '', this.tall(), !!(p.ach && p.ach.full)].join(':');
if (key === this.key) return this.busy;
this.key = key; this.file = null;
if (!navigator.share || !navigator.canShare) return (this.busy = Promise.resolve(null));
return (this.busy = card(p, this.tall()).then((f) => { if (this.key === key) this.file = f; return f; }).catch(() => null));
}
go(p) {
const text = line(p), data = { title: 'DEGEN DRIFT', text, url: GAME_URL };
if (navigator.share) {
let withFile = false;
try { withFile = !!(this.file && navigator.canShare && navigator.canShare({ files: [this.file] })); } catch (e) { withFile = false; }
if (withFile) data.files = [this.file];
let ask; try { ask = navigator.share(data); } catch (e) { ask = Promise.reject(e); }
return Promise.resolve(ask).then(() => 'shared', (e) => (e && e.name === 'AbortError' ? 'cancelled' : this.copy(text)));
}
return this.copy(text);
}
copy(text) {
const all = text + ' ' + GAME_URL;
const old = () => { try { const t = document.createElement('textarea'); t.value = all; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok; } catch (e) { return false; } };
const done = (ok) => { this.ui.toast(ok ? 'Copied. Paste it anywhere.' : GAME_URL); return ok ? 'copied' : 'shown'; };
try { if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(all).then(() => done(true), () => done(old())); } catch (e) { }
return Promise.resolve(done(old()));
}
}

