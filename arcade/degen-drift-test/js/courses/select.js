
import { REGIONS, COURSES, DIFF_MAX, STAR_MAX } from './index.js?v=1.4.2-smooth1';
import { FOES } from '../data/foes.js?v=1.4.2-smooth1';
import * as S from '../duel/slips.js?v=1.4.2-smooth1';
import { SlipsUI, bossCard, CARIC, TICK } from '../duel/slipsui.js?v=1.4.2-smooth1';
import { miniMap } from './route.js?v=1.4.2-smooth1';
import * as G from '../garage.js?v=1.4.2-smooth1';
import * as ART from '../art.js?v=1.4.2-smooth1';
import { crest, verdictHtml, starLock, levelRow } from '../levelui.js?v=1.4.2-smooth1';
import * as EM from '../emblems.js?v=1.4.2-smooth1';
import { sweep } from '../sweep.js?v=1.4.2-smooth1';
import * as CB from '../classbadges.js?v=1.4.2-smooth1';
import { carById } from '../data/cars.js?v=1.4.2-smooth1';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (n) => Math.round(n).toLocaleString('en-US');
export const REGION_TINT = { harbour: '#ff7a3c', canyon: '#ff9a3a', mountain: '#6aa8ff', neon: '#ff3fa4', summit: '#d8d0ff', caldera: '#ff6a2a', starway: '#5affc8' };
export function courseKm(c) {
if (c._km) return c._km;
let L = 0; const P = c.points; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; L += Math.hypot(b[0] - a[0], b[1] - a[1]); }
return (c._km = L / 1000);
}
export function mapSvg(c, w = 132, h = 84, cls = 'cmap') {
const m = ((c._map ||= {})[`${w}x${h}`] ||= miniMap(c, w, h)), tint = REGION_TINT[c.region] || '#36f2ff';
return `<svg class="${cls}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><path d="${m.d}" fill="none" stroke="rgba(0,0,0,0.55)" stroke-width="5" stroke-linejoin="round"/><path d="${m.d}" fill="none" stroke="${tint}" stroke-width="2.2" stroke-linejoin="round"/><circle cx="${m.start[0]}" cy="${m.start[1]}" r="3.4" fill="#fff"/></svg>`;
}
const stars = (n, top) => `<span class="stars">${[0, 1, 2].map((i) => ART.star(i < n, 13)).join('')}</span>${top ? ' <b class="deg">DEGENERATE</b>' : ''}`;
export function worldOf(p, id, starN = G.starsOf(p)) {
const cs = COURSES.filter((c) => c.region === id), foe = FOES.find((f) => f.region === id);
const got = cs.reduce((a, c) => a + ((p.best[c.id] && p.best[c.id].stars) || 0), 0);
const lock = cs.every((c) => G.courseLock(p, c, starN)) ? G.courseLock(p, cs[0], starN) : null;
return { cs, foe, got, max: cs.length * 3, lock, won: !!(foe && S.beaten(p, foe.id)) };
}
const starCount = (got, max, won) => `<span class="wst">${EM.star(16)}<b class="num">${got}</b><small class="num">/${max}</small>${won ? SlipsUI.crown(16) : ''}</span>`;
const PG_ICON = '<svg class="pgic" viewBox="0 0 64 64" aria-hidden="true"><path d="M8 50h48" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity="0.5"/><path d="M24 50l6-34h4l6 34z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M26.5 37h11M28.3 27h7.4" stroke="currentColor" stroke-width="3"/><path d="M44 22c4 2 8 2 12 0M8 22c4-2 8-2 12 0" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" opacity="0.65"/></svg>';
export function worldList(ui) {
const g = ui.g, p = g.progress, starN = G.starsOf(p), cur = ui.region || g.cardCourse.region;
const cards = REGIONS.map((r, i) => {
const W = worldOf(p, r.id, starN);
return `<button class="wcard ${r.id === cur ? 'cur' : ''} ${W.lock ? 'locked' : ''} ${W.won ? 'won' : ''}" data-act="region" data-region="${r.id}" style="--tint:${REGION_TINT[r.id]};--i:${i}" aria-label="${esc(r.name)}${W.lock ? ', locked' : ''}">
      ${crest(r.id, 96, 'wcrest')}${ART.title(r.name.toUpperCase(), 'wname', W.lock ? 'grey' : 'chrome')}
      <span class="wmeta">${W.lock ? starLock(W.lock) : starCount(W.got, W.max, W.won)}</span></button>`;
}).join('');
const pg = ui.provingGrounds() ? `<button class="wcard pg" data-act="proving" style="--tint:#36f2ff;--i:${REGIONS.length}" aria-label="Proving grounds">${PG_ICON}${ART.title('PROVING GROUNDS', 'wname', 'cyan')}<span class="wmeta"><span class="wtag">FREE DRIVE</span></span></button>` : '';
return `<div class="wlist panel fp">
    <div class="chead">${ART.title('WORLDS')}${starCount(starN, STAR_MAX, false).replace('class="wst"', 'class="wst total"')}${levelRow(p, { share: false })}</div>
    <div class="pbody"><div class="wcards">${cards}${pg}</div></div>
    <div class="pfoot"><button class="btn back" data-act="title" data-back>Back</button></div>
  </div>`;
}
export function courseList(ui) {
const g = ui.g, p = g.progress, cur = g.cardCourse, starN = G.starsOf(p);
const region = ui.region || cur.region, reg = REGIONS.find((r) => r.id === region) || REGIONS[0], W = worldOf(p, reg.id, starN);
if (sweep('bigcards')) return bigList(ui, reg, W);
const cards = W.cs.map((c) => {
const best = p.best[c.id], on = c.id === cur.id, lock = G.courseLock(p, c, starN);
return `<button class="ccard ${on ? 'cur' : ''} ${lock ? 'locked' : ''}" data-act="pick" data-id="${c.id}" style="--tint:${REGION_TINT[c.region]}">
      ${mapSvg(c)}
      <span class="cnum">COURSE ${c.number}</span>
      ${ART.title(c.name, 'cname')}
      <span class="cdiff"><i style="width:${(100 * c.difficulty / DIFF_MAX).toFixed(1)}%"></i></span>
      <span class="cmeta">DIFFICULTY <span class="num">${c.difficulty}</span> &middot; ${courseKm(c).toFixed(1)} km</span>
      <span class="cbest">${stars(best ? best.stars : 0, best && best.top)}${best ? ` <span class="num">${fmt(best.score)}</span>` : ''}</span>
      ${lock ? starLock(lock, 'verdict') : verdictHtml(p, c)} <!-- 12-03 (ruling 67): the course card's one recommendation, here too -->
    </button>`;
}).join('') + (W.foe ? bossCard(p, W.foe, starN, REGION_TINT[reg.id]) : '');
if (W.foe) SlipsUI.warm(g, W.foe);
return `<div class="clist panel fp" data-region="${reg.id}" style="--tint:${REGION_TINT[reg.id]}">
    <div class="chead">${crest(reg.id, 44, 'whead')}${ART.title(reg.name.toUpperCase(), 'wtitle')}${W.lock ? starLock(W.lock) : starCount(W.got, W.max, W.won)}</div>
    <div class="pbody"><div class="ccards${W.foe ? ' five' : ''}">${cards}</div></div>
    <div class="pfoot"><button class="btn" data-act="garage">Garage</button><button class="btn back" data-act="worlds" data-back>Back</button></div>
  </div>`;
}
export function pick(ui, id) {
ui.g.choose(id); ui.region = ui.g.cardCourse.region;
ui.course();
}
const listRoad = (c, w, h, t, top = 0) => { const m = ((c._map ||= {})[`${w}x${h - top}`] ||= miniMap(c, w, h - top, t)), P = (k, s) => `<path d="${m.d}" stroke="${s}" stroke-width="${(t * k).toFixed(1)}"/>`; return `<svg class="cmap" viewBox="0 0 ${w} ${h}" fill="none" stroke-linejoin="round" aria-hidden="true"><g transform="translate(0 ${top})">${P(1.9, 'rgba(4,1,12,0.6)')}${P(1, REGION_TINT[c.region])}${P(0.42, '#1a0b36')}<circle cx="${m.start[0]}" cy="${m.start[1]}" r="${t * 0.75}" fill="#fff" stroke="#12062a" stroke-width="${t * 0.3}"/></g></svg>`; };
const GAUGE = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.6 18.5a9.2 9.2 0 1 1 14.8 0M12 13.2l4-5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
const LEFT = (svg) => svg.replace('<svg ', '<svg preserveAspectRatio="xMinYMid meet" ');
export function nextOf(p, cs, starN = G.starsOf(p)) {
const rate = G.rating(p), open = cs.filter((c) => !G.courseLock(p, c, starN) && G.verdict(rate, c.difficulty).cls !== 'bad'), n = (c) => (p.best[c.id] ? p.best[c.id].stars || 0 : 0);
const near = (c) => Math.min(1, ((p.best[c.id] || {}).score || 0) / c.stars[n(c)]);
return open.find((c) => !n(c)) || open.filter((c) => n(c) < 3).sort((a, b) => near(b) - near(a))[0] || null;
}
let shape = null, turns = null; const isShort = () => document.documentElement.classList.contains('short');
function bigList(ui, reg, W) {
const p = ui.g.progress, cur = ui.g.cardCourse, starN = G.starsOf(p), next = nextOf(p, W.cs, starN), short = shape = isShort();
turns ||= import('../fit.js?v=1.4.2-smooth1').then((m) => m.onFit(() => { if (ui.name === 'courses' && isShort() !== shape) ui.courses(); }));
const cards = W.cs.map((c) => {
const best = p.best[c.id], lock = G.courseLock(p, c, starN), on = c === next, top = !!(best && best.top);
return `<button class="ccard ${c.id === cur.id ? 'cur' : ''} ${on ? 'next' : ''} ${lock ? 'locked' : ''}" data-act="pick" data-id="${c.id}" style="--tint:${REGION_TINT[c.region]}">
      ${short ? listRoad(c, 96, 96, 5.5) : listRoad(c, 200, 290, 8.5, on || top ? 36 : 0)}
      ${on ? `<span class="cnext">${ART.title('NEXT', '', 'chrome', 1.2)}</span>` : ''}${top ? ART.degenerateBadge('cdeg') : ''}
      <span class="cnum">COURSE ${c.number}</span><span class="ckm"><span class="cdif" role="img" aria-label="Difficulty ${c.difficulty}">${GAUGE}<b class="num">${c.difficulty}</b></span><b class="num">${courseKm(c).toFixed(1)}</b> KM</span>
      ${LEFT(ART.title(c.name, 'cname'))}
      <span class="cbest"><span class="stars">${[0, 1, 2].map((i) => ART.star(i < (best ? best.stars : 0), 13)).join('')}</span>${best ? `<span class="num">${fmt(best.score)}</span>` : ''}</span>
      ${lock ? starLock(lock, 'verdict') : verdictHtml(p, c)}
    </button>`;
}).join('') + (W.foe ? bossCard(p, W.foe, starN, REGION_TINT[reg.id]) : '');
if (W.foe) SlipsUI.warm(ui.g, W.foe);
return `<div class="clist panel fp" data-region="${reg.id}" style="--tint:${REGION_TINT[reg.id]}">
    <div class="chead">${crest(reg.id, 44, 'whead')}${ART.title(reg.name.toUpperCase(), 'wtitle')}${W.lock ? starLock(W.lock) : starCount(W.got, W.max, W.won)}</div>
    <div class="pbody"><div class="ccards${W.foe ? ' five' : ''}">${cards}</div></div>
    <div class="pfoot"><button class="btn" data-act="garage">Garage</button><button class="btn back" data-act="worlds" data-back>Back</button></div>
  </div>`;
}
function bigRoad(track, tint) {
const N = track.n, X = track.x, Z = track.z, W = 620, H = 560, pad = 34;
let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < N; i++) { if (X[i] < x0) x0 = X[i]; if (X[i] > x1) x1 = X[i]; if (Z[i] < z0) z0 = Z[i]; if (Z[i] > z1) z1 = Z[i]; }
const k = Math.min((W - 2 * pad) / (x1 - x0), (H - 2 * pad) / (z1 - z0)), ox = (W - (x1 - x0) * k) / 2, oz = (H - (z1 - z0) * k) / 2;
const at = (i) => { i = ((Math.round(i) % N) + N) % N; return [ox + (x1 - X[i]) * k, oz + (z1 - Z[i]) * k]; }, st = Math.max(1, Math.round(5 / track.step));
const line = (a, b) => { let d = ''; for (let i = a; i < b; i += st) { const q = at(i); d += (d ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); } const e = at(b); return d + `L${e[0].toFixed(1)} ${e[1].toFixed(1)}`; };
const all = line(0, N - 1) + 'Z';
const u = 1 / k / track.step, zn = track.zones.map((z) => { const a = Math.round(z.s0 / track.step); return [a, a + Math.round(z.len / track.step)]; }).sort((a, b) => a[0] - b[0]), cuts = [];
zn.forEach((z, i) => { const y = zn[(i + 1) % zn.length], a = y[0] + (i + 1 < zn.length ? 0 : N), g = a - z[1]; if (y === z || Math.abs(g) * track.step * k > 20) return; const m = Math.round(z[1] + g / 2), h = Math.max(1, Math.round(3 * u)); z[1] = m - h; y[0] += m + h - a; cuts.push(line(m - h - 1, m + h + 1)); });
const zs = zn.map((z) => line(z[0], z[1])).join(''), ends = zn.flat(), off = (i, e) => { const d = (((i - e) % N) + N) % N; return Math.min(d, N - d); };
const way = (i) => { const a = at(i - 3), b = at(i + 3); return Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; };
const inZone = (i) => track.zones.some((z) => { const s = (((i % N) + N) % N) * track.step; return (s >= z.s0 && s <= z.s0 + z.len) || s + track.length <= z.s0 + z.len; });
const clear = (i) => ends.every((e) => off(i, e) > 20 * u) && off(i, Math.round(24 * u)) > 58 * u;
let ar = ''; for (let j = 1; j < 12; j++) { let i = Math.round(N * j / 12), o = 0; while (o < N / 26 && !clear(i + o) && !clear(i - o)) o += 2; if (o >= N / 26) continue; i += clear(i + o) ? o : -o; const q = at(i); ar += `<path transform="translate(${q[0].toFixed(1)} ${q[1].toFixed(1)}) rotate(${way(i).toFixed(0)})" d="M-4 -6L4 0L-4 6" stroke="${inZone(i) ? '#1c0c36' : tint}"/>`; }
const s = at(0), a = way(0), go = at(Math.round(46 / k / track.step)), P = (w, c, more = '', d = all) => `<path d="${d}" stroke="${c}" stroke-width="${w}" ${more}/>`;
return `<svg class="croad" viewBox="0 0 ${W} ${H}" fill="none" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
    ${P(44, '#0a0418', 'opacity=".28"')}${P(30, tint, 'opacity=".12"')}${P(24, '#0a0418')}${P(18, tint)}${P(12, '#1c0c36')}
    <g stroke-linecap="butt">${P(34, tint, 'opacity=".3"', zs)}${P(19, tint, '', zs)}${P(24.4, '#0a0418', '', cuts.join(''))}</g>
    <g stroke-width="3.6">${ar}</g>
    <g transform="translate(${s[0].toFixed(1)} ${s[1].toFixed(1)}) rotate(${a.toFixed(0)})"><path d="M-6 -17h12v34h-12z" fill="#0a0418"/><path d="M-5 -16h5v8h-5zM0 -8h5v8h-5zM-5 0h5v8h-5zM0 8h5v8h-5z" fill="#fff"/><path d="M0 -16h5v8h-5zM-5 -8h5v8h-5zM0 0h5v8h-5zM-5 8h5v8h-5z" fill="#241046"/></g>
    <path transform="translate(${go[0].toFixed(1)} ${go[1].toFixed(1)}) rotate(${way(Math.round(46 / k / track.step)).toFixed(0)})" d="M-13 -13L13 0L-13 13L-6 0Z" fill="#fff" stroke="#0a0418" stroke-width="5" paint-order="stroke"/></svg>
    <svg class="croad cgo" viewBox="0 0 ${W} ${H}" fill="none" stroke-linecap="round" aria-hidden="true"><path class="crun" d="${all}" pathLength="100" stroke="#fff" stroke-width="8" stroke-dasharray="2.4 97.6" style="animation-duration:${(track.length / 190).toFixed(1)}s"/></svg>`;
}
const PIN = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 21L9 3M20 21L15 3M12 4v3M12 10.500v3.500M12 17.500v3.500" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>', LIT = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18C5 9 12 16 20 5" fill="none" stroke="var(--tint)" stroke-width="7" stroke-linecap="round"/></svg>';
export function courseCard(ui) {
const g = ui.g, p = g.progress, c = g.cardCourse, T = g.cardTrack(), tint = REGION_TINT[c.region] || '#36f2ff', reg = REGIONS.find((r) => r.id === c.region), lock = G.courseLock(p, c), rate = G.rating(p), car = carById(p.car);
const best = p.best[c.id], bs = best ? best.score : 0, got = best ? best.stars : 0, top = !!(best && best.top), pct = (v) => (100 * Math.min(v, DIFF_MAX) / DIFF_MAX).toFixed(1), cond = G.condition(p);
const rung = (pts, on, next, icon, cls = '') => `<div class="rung ${on ? 'got' : ''} ${next ? 'next' : ''} ${cls}">${icon}<b class="num">${fmt(pts)}</b>${next && bs && pts > bs ? `<small class="num">+${fmt(pts - bs)}</small>` : ''}${on ? TICK(16) : ''}</div>`;
const R = [1, 2, 3].map((n) => rung(c.stars[n - 1], got >= n, !lock && got === n - 1, `<span class="tstars" role="img" aria-label="${['One star', 'Two stars', 'Three stars'][n - 1]}">${[0, 1, 2].map((i) => (i < n ? ART.star(got >= n, 20) : '')).join('')}</span>`));
R.push(rung(c.degenerate, top, got === 3 && !top, `${ART.degenerateBadge('tierbadge')}${ART.title('DEGENERATE', 'rdeg', top ? 'gold2' : 'lilac')}`, 'deg'));
if (best) R.splice(top ? 4 : got, 0, `<div class="rbest"><span>YOUR BEST</span><b class="num">${fmt(bs)}</b></div>`);
return `<div class="card big panel fp" style="--tint:${tint}"><div class="pbody">
      <div class="cway">${bigRoad(T, tint)}</div>
      <div class="cinfo">
        <div class="kicker">${esc(reg ? reg.name.toUpperCase() : '')} &middot; COURSE ${c.number || 1} OF ${COURSES.length}${ui.ghost.has(c) ? ' &middot; <span class="ghost">GHOST ON</span>' : ''}</div>
        ${LEFT(ART.title(c.name, 'ctitle'))}
        <div class="cfacts"><span class="fact">${PIN}<b class="num">${(T.length / 1000).toFixed(2)}</b>KM</span><span class="fact">${LIT}<b class="num">${T.zones.length}</b>ZONES</span></div>
        <div class="cmeter"><span class="cyou">${esc(car.name)} ${CB.badge(car.type, 14)} <b class="num">${rate}</b></span><span class="cthis">${GAUGE}DIFFICULTY <b class="num">${c.difficulty}</b></span>
          <div class="bar"><i style="width:${pct(rate)}%"></i><em style="left:${pct(c.difficulty)}%"></em></div>${verdictHtml(p, c)}</div>
        <div class="ladder">${R.reverse().join('')}</div>
      </div></div>
      <div class="pfoot"><button class="btn primary" data-act="start" ${lock ? 'disabled' : ''}>${lock ? starLock(lock) : 'Start run'}</button><span class="cback"><button class="btn" data-act="garage">Garage${cond < 50 ? `<span class="gcond ${cond < 25 ? 'bad' : ''}">${CARIC(20)}<b class="num">${cond}%</b></span>` : ''}</button><button class="btn" data-act="back" data-to="courses" data-back>Back</button></span></div></div>`;
}

