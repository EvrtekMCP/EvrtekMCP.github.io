// DEGEN DRIFT: THE CITY MAP (12-03, ruling 68). The worlds as districts of one city, drawn from the plan (js/city/plan.js)
// and nothing else: the coast, the hills as contour lines, the rivers, the roads, every course's own road where it lies,
// the landmarks, and the garage, the car shop and the proving grounds as places. Shown in place of the WORLDS cards while
// the switch is on (js/config.js cityMapOn; js/ui.js worlds()); fetched the first time it is wanted, never at boot.
//   The art is one canvas, drawn once per size (no image files; the crests and the foes' portraits are the game's own).
//   Over it: an SVG of the districts' shapes (a tap anywhere in one is a tap on it), and a plate per district and place
//   (real buttons, so Tab and Enter reach them). An open district glows in its colour with its stars; a locked one is
//   dimmed under a padlock and the stars it needs, and a tap on it only shakes its padlock. Its foe waits at its landmark:
//   the portrait once the district is open, a dark figure before.
import { VIEW, LAND, BREAKWATER, PIERS, ISLAND, CRATER, STORM, RIVERS, TERRAIN, heightAt, DISTRICTS, ROADS, GRID, PLACES, roadPts, placeCourse } from './plan.js?v=1.2.8-city3';
import { REGIONS, COURSES, STAR_MAX } from '../courses/index.js?v=1.2.8-city3';
import { REGION_TINT, worldOf } from '../courses/select.js?v=1.2.8-city3';
import * as G from '../garage.js?v=1.2.8-city3';
import * as ART from '../art.js?v=1.2.8-city3';
import * as EM from '../emblems.js?v=1.2.8-city3';
import { crest, starLock, levelRow } from '../levelui.js?v=1.2.8-city3';
import { SlipsUI } from '../duel/slipsui.js?v=1.2.8-city3';
import { portraitHtml, figure } from '../duel/foeart.js?v=1.2.8-city3';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
// a small fixed-seed random, so the trees and the blocks stand in the same places every time
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };

// ---- the places' icons (drawn here, in the lettering's colours)
const ICON = {
  garage: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M3 13L16 5l13 8v14H3z" fill="rgba(8,4,18,0.8)" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8 27V15h16v12" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 19h16M8 23h16" stroke="currentColor" stroke-width="1.4" opacity="0.7"/></svg>',
  shop: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M3 27V11h26v16" fill="rgba(8,4,18,0.8)" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M2 11l3-6h22l3 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M7 22l2-4.5c.4-.8 1-1.2 1.9-1.2h10.2c.9 0 1.5.4 1.9 1.2L25 22v2.5H7z" fill="currentColor" opacity="0.9"/><circle cx="11" cy="24.6" r="1.8" fill="#0b0618"/><circle cx="21" cy="24.6" r="1.8" fill="#0b0618"/></svg>',
  proving: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 50h48" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" opacity="0.5"/><path d="M24 50l6-34h4l6 34z" fill="rgba(8,4,18,0.8)" stroke="currentColor" stroke-width="3.4" stroke-linejoin="round"/><path d="M26.5 37h11M28.3 27h7.4" stroke="currentColor" stroke-width="3.4"/></svg>',
};
const PLACE_TITLE = { garage: ['GARAGE', 'cyan'], shop: ['CAR SHOP', 'gold2'], proving: ['PROVING GROUNDS', 'cyan'] };

// ---- the state of each district for a career
function stateOf(ui) {
  const g = ui.g, p = g.progress, starN = G.starsOf(p), cur = ui.region || g.cardCourse.region;
  const D = {};
  for (const r of REGIONS) { const W = worldOf(p, r.id, starN); D[r.id] = { lock: W.lock, got: W.got, max: W.max, won: W.won, foe: W.foe, cur: r.id === cur }; }
  const C = {}; for (const c of COURSES) C[c.id] = !!G.courseLock(p, c, starN);
  return { D, C, starN, key: REGIONS.map((r) => (D[r.id].lock ? 'L' : 'O') + D[r.id].got + (D[r.id].won ? 'W' : '') + (D[r.id].cur ? 'C' : '')).join('|') + '|' + COURSES.map((c) => (C[c.id] ? 1 : 0)).join('') };
}

// ---- the screen's DOM (js/ui.js puts it in the screen, then calls mount)
export function cityHtml(ui) {
  const p = ui.g.progress, S = stateOf(ui), regions = Object.fromEntries(REGIONS.map((r) => [r.id, r]));
  const plates = DISTRICTS.map((d, i) => {
    const r = regions[d.id], s = S.D[d.id], tint = REGION_TINT[d.id];
    const meta = s.lock ? starLock(s.lock) : `<span class="wst">${EM.star(15)}<b class="num">${s.got}</b><small class="num">/${s.max}</small>${s.won ? SlipsUI.crown(15) : ''}</span>`;
    const label = `${r.name}${s.lock ? `, locked: ${s.lock.stars} stars` : `, ${s.got} of ${s.max} stars`}`;
    return `<button class="cplate dist${s.lock ? ' locked' : ''}${s.cur ? ' cur' : ''}${s.won ? ' won' : ''}" data-act="${s.lock ? 'citylock' : 'region'}" data-region="${d.id}" data-k="${d.id}" style="--tint:${tint};--i:${i}" aria-label="${esc(label)}">
      ${crest(d.id, 40, 'ccrest')}<span class="cpt">${ART.title(r.name.toUpperCase(), 'cpn', s.lock ? 'grey' : 'chrome')}<span class="cpm">${meta}</span></span></button>`;
  }).join('');
  const places = PLACES.filter((pl) => pl.id !== 'proving' || ui.provingGrounds()).map((pl, i) => {
    const [t, tone] = PLACE_TITLE[pl.id];
    return `<button class="cplate place cpl-${pl.id}" data-act="${pl.act}" data-k="${pl.id}" style="--i:${DISTRICTS.length + i}" aria-label="${esc(t.charAt(0) + t.slice(1).toLowerCase())}">${ICON[pl.id]}${ART.title(t, 'cpn', tone)}</button>`;
  }).join('');
  const bosses = DISTRICTS.map((d) => {
    const s = S.D[d.id], f = s.foe; if (!f) return '';
    const face = s.lock ? `<span class="fport fsil">${figure(f, '90 10 420 420')}</span>` : portraitHtml(f, 'fport');
    return `<span class="cboss${s.lock ? ' locked' : ''}${s.won ? ' won' : ''}" data-k="boss-${d.id}" style="--c1:${f.c1};--c2:${f.c2}" aria-hidden="true">${face}${s.won ? SlipsUI.crown(16) : ''}</span>`;
  }).join('');
  const total = `<span class="wst total">${EM.star(16)}<b class="num">${S.starN}</b><small class="num">/${STAR_MAX}</small></span>`;
  return `<div class="citymap" data-state="${S.key}">
    <canvas class="cmart" aria-hidden="true"></canvas>
    <svg class="cmhit" aria-hidden="true"></svg>
    <div class="cmpins">${bosses}</div>
    <div class="cmplates">${plates}${places}</div>
    <div class="cmhead">${total}${levelRow(p, { share: false, hex: 26 })}</div>
    <div class="cmfoot"><button class="btn back" data-act="title" data-back>Back</button></div>
  </div>`;
}

// ---- the fit: the frame (VIEW) whole inside the safe part of the screen, under the head; the art fills the rest
function fitOf(el) {
  const W = el.clientWidth, H = el.clientHeight, cs = getComputedStyle(el.parentElement);
  const st = parseFloat(cs.paddingTop) || 0, sr = parseFloat(cs.paddingRight) || 0, sb = parseFloat(cs.paddingBottom) || 0, sl = parseFloat(cs.paddingLeft) || 0;
  const head = el.querySelector('.cmhead'), hh = head ? head.offsetHeight : 40, pad = Math.max(8, Math.min(W, H) * 0.02);
  const l = sl + pad, r = sr + pad, t = st + hh + pad * 0.6, b = sb + pad * 0.6;
  const cw = VIEW.x1 - VIEW.x0, ch = VIEW.y1 - VIEW.y0, k = Math.min((W - l - r) / cw, (H - t - b) / ch);
  const ox = l + (W - l - r - cw * k) / 2 - VIEW.x0 * k, oy = t + (H - t - b - ch * k) / 2 + VIEW.y1 * k;
  return { W, H, k, ox, oy, safe: { l: sl + 4, r: W - sr - 4, t: st + 4, b: H - sb - 4 }, X: (x) => ox + x * k, Y: (y) => oy - y * k };
}

// ---- the contours: marching squares over the plan's heights, once (in metres), every STEP metres up
const STEP = 120, CELL = 110;
let contourCache = null;
function contours() {
  if (contourCache) return contourCache;
  const x0 = VIEW.x0 - 2500, y0 = VIEW.y0 - 1500, nx = Math.ceil((VIEW.x1 - VIEW.x0 + 5000) / CELL), ny = Math.ceil((VIEW.y1 - VIEW.y0 + 4000) / CELL);
  const h = new Float32Array((nx + 1) * (ny + 1));
  let top = 0;
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const v = heightAt(x0 + i * CELL, y0 + j * CELL); h[j * (nx + 1) + i] = v; if (v > top) top = v; }
  const levels = [];
  for (let lv = STEP; lv < top; lv += STEP) {
    const seg = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = h[j * (nx + 1) + i], b = h[j * (nx + 1) + i + 1], c = h[(j + 1) * (nx + 1) + i + 1], d = h[(j + 1) * (nx + 1) + i];
      const idx = (a > lv ? 1 : 0) | (b > lv ? 2 : 0) | (c > lv ? 4 : 0) | (d > lv ? 8 : 0);
      if (idx === 0 || idx === 15) continue;
      const X = x0 + i * CELL, Y = y0 + j * CELL, t = (p, q) => (lv - p) / (q - p);
      const eB = [X + t(a, b) * CELL, Y], eR = [X + CELL, Y + t(b, c) * CELL], eT = [X + t(d, c) * CELL, Y + CELL], eL = [X, Y + t(a, d) * CELL];
      const E = { 1: [eL, eB], 2: [eB, eR], 3: [eL, eR], 4: [eR, eT], 5: [eL, eT, eB, eR], 6: [eB, eT], 7: [eL, eT], 8: [eL, eT], 9: [eB, eT], 10: [eL, eB, eR, eT], 11: [eR, eT], 12: [eL, eR], 13: [eB, eR], 14: [eL, eB] }[idx];
      for (let q = 0; q < E.length; q += 2) seg.push(E[q][0], E[q][1], E[q + 1][0], E[q + 1][1]);
    }
    levels.push({ lv, seg });
  }
  return (contourCache = { levels, top });
}

// ---- the art
function poly(ctx, F, pts, close = true) { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(F.X(x), F.Y(y)) : ctx.moveTo(F.X(x), F.Y(y)))); if (close) ctx.closePath(); }
function glowLine(ctx, widths, colour, alphas) { for (let i = 0; i < widths.length; i++) { ctx.lineWidth = widths[i]; ctx.strokeStyle = rgba(colour, alphas[i]); ctx.stroke(); } }

function draw(canvas, F, S) {
  const dpr = Math.min(3, window.devicePixelRatio || 1), ctx = canvas.getContext('2d');
  canvas.width = Math.round(F.W * dpr); canvas.height = Math.round(F.H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const px = (m) => m * F.k; // metres to pixels
  const s = Math.max(0.7, Math.min(1.35, F.k / 0.06)); // line weights: a phone's map is about 0.04 px a metre, a computer's 0.09
  // the sea: deep violet into the dark, a faint synthwave grid on it
  const sea = ctx.createLinearGradient(0, F.Y(5000), 0, F.H);
  sea.addColorStop(0, '#16103a'); sea.addColorStop(1, '#07051a');
  ctx.fillStyle = sea; ctx.fillRect(0, 0, F.W, F.H);
  ctx.beginPath();
  for (let x = Math.floor((-F.ox / F.k) / 600) * 600; F.X(x) < F.W; x += 600) { ctx.moveTo(F.X(x), 0); ctx.lineTo(F.X(x), F.H); }
  for (let y = Math.floor(((F.oy - F.H) / F.k) / 600) * 600; F.Y(y) > 0; y += 600) { ctx.moveTo(0, F.Y(y)); ctx.lineTo(F.W, F.Y(y)); }
  ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,63,164,0.07)'; ctx.stroke();
  // the land: plum, lighter up the hills
  const land = ctx.createLinearGradient(0, F.Y(9000), 0, F.Y(1500));
  land.addColorStop(0, '#2a1846'); land.addColorStop(1, '#1d1134');
  ctx.fillStyle = land; poly(ctx, F, LAND); ctx.fill();
  ctx.fillStyle = '#1a0f22'; poly(ctx, F, ISLAND); ctx.fill();
  // the districts' ground, each a soft wash of its colour from its middle
  for (const d of DISTRICTS) {
    const [lx, ly] = d.label, g = ctx.createRadialGradient(F.X(lx), F.Y(ly), 0, F.X(lx), F.Y(ly), px(4200));
    g.addColorStop(0, rgba(REGION_TINT[d.id], 0.2)); g.addColorStop(1, rgba(REGION_TINT[d.id], 0.05));
    ctx.fillStyle = g; poly(ctx, F, d.poly); ctx.fill();
  }
  // the hills: contour lines on the land (brighter higher up), and the snow on the summit
  ctx.save(); ctx.beginPath();
  for (const P of [LAND, ISLAND]) { P.forEach(([x, y], i) => (i ? ctx.lineTo(F.X(x), F.Y(y)) : ctx.moveTo(F.X(x), F.Y(y)))); ctx.closePath(); }
  ctx.clip();
  const CT = contours();
  for (const { lv, seg } of CT.levels) {
    ctx.beginPath(); for (let q = 0; q < seg.length; q += 4) { ctx.moveTo(F.X(seg[q]), F.Y(seg[q + 1])); ctx.lineTo(F.X(seg[q + 2]), F.Y(seg[q + 3])); }
    const f = lv / 1500, major = lv % 600 === 0;
    ctx.lineWidth = (major ? 1.25 : 0.8) * s; ctx.strokeStyle = `rgba(${Math.round(170 + 70 * f)},${Math.round(140 + 90 * f)},255,${(0.12 + 0.3 * f + (major ? 0.08 : 0)).toFixed(3)})`; ctx.stroke();
  }
  const snow = ctx.createRadialGradient(F.X(13500), F.Y(7500), 0, F.X(13500), F.Y(7500), px(1900));
  snow.addColorStop(0, 'rgba(240,236,255,0.42)'); snow.addColorStop(0.55, 'rgba(220,214,255,0.14)'); snow.addColorStop(1, 'rgba(220,214,255,0)');
  ctx.fillStyle = snow; ctx.fillRect(0, 0, F.W, F.H);
  ctx.restore();
  // the coast and the breakwater, in cyan neon
  poly(ctx, F, LAND); glowLine(ctx, [7 * s, 3 * s, 1.3 * s], '#36f2ff', [0.08, 0.2, 0.85]);
  poly(ctx, F, ISLAND); glowLine(ctx, [7 * s, 3 * s, 1.3 * s], '#ff8a4a', [0.1, 0.25, 0.85]);
  poly(ctx, F, BREAKWATER, false); glowLine(ctx, [Math.max(4, px(90)), Math.max(2, px(50))], '#36f2ff', [0.25, 0.9]);
  for (const pr of PIERS) { poly(ctx, F, pr, false); glowLine(ctx, [Math.max(3, px(60)), Math.max(1.5, px(30))], '#36f2ff', [0.2, 0.75]); }
  // the canyon: mesas, flat tops of red rock
  {
    const R = rng(7);
    for (const [mx, my, w, hgt] of [[400, 4900, 700, 380], [2500, 4500, 420, 300], [300, 6900, 650, 420], [2700, 7300, 600, 380], [1100, 8300, 800, 300], [2900, 6400, 380, 260]]) {
      const pts = []; for (let a = 0; a < 10; a++) { const t = a / 10 * Math.PI * 2, j = 0.8 + 0.35 * R(); pts.push([mx + Math.cos(t) * w / 2 * j, my + Math.sin(t) * hgt / 2 * j]); }
      poly(ctx, F, pts); ctx.fillStyle = 'rgba(255,122,60,0.2)'; ctx.fill(); ctx.lineWidth = 1.2 * s; ctx.strokeStyle = 'rgba(255,170,110,0.5)'; ctx.stroke();
    }
  }
  // the forests: pines up the ridge and the summit's lower slopes (none on the snow, the canyon or downtown)
  {
    const R = rng(11), mtn = DISTRICTS.find((d) => d.id === 'mountain'), sum = DISTRICTS.find((d) => d.id === 'summit'), hb = DISTRICTS.find((d) => d.id === 'harbour');
    const size = Math.max(2.2, Math.min(4.2, px(110)));
    ctx.beginPath();
    for (let n = 0; n < 900; n++) {
      const x = 2800 + R() * 13400, y = 4300 + R() * 4600, h = heightAt(x, y);
      const ok = (inPoly(mtn.poly, x, y) && h > 90) || (inPoly(sum.poly, x, y) && h > 160 && h < 900) || (inPoly(hb.poly, x, y) && h > 30 && y > 3900);
      if (!ok || !inPoly(LAND, x, y)) continue;
      const X = F.X(x), Y = F.Y(y); ctx.moveTo(X, Y - size); ctx.lineTo(X + size * 0.7, Y + size * 0.6); ctx.lineTo(X - size * 0.7, Y + size * 0.6); ctx.closePath();
    }
    ctx.fillStyle = 'rgba(46,190,170,0.32)'; ctx.fill();
  }
  // downtown: the grid of streets and its lit blocks
  {
    const d = DISTRICTS.find((q) => q.id === GRID.district);
    ctx.save(); poly(ctx, F, d.poly); ctx.clip();
    const a = GRID.angle * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), [gx, gy] = GRID.origin, st = GRID.step, R = rng(3);
    const P = (u, v) => [gx + u * ca - v * sa, gy + u * sa + v * ca];
    for (let u = -10; u < 10; u++) for (let v = -8; v < 8; v++) {
      const [cx, cy] = P((u + 0.5) * st, (v + 0.5) * st); if (!inPoly(d.poly, cx, cy) || !inPoly(LAND, cx, cy)) continue;
      const b = 0.3 + 0.18 * R(), q = [P((u + b) * st, (v + b) * st), P((u + 1 - b) * st, (v + b) * st), P((u + 1 - b) * st, (v + 1 - b) * st), P((u + b) * st, (v + 1 - b) * st)];
      poly(ctx, F, q); ctx.fillStyle = R() < 0.5 ? 'rgba(255,63,164,0.3)' : 'rgba(138,92,255,0.34)'; ctx.fill();
      if (R() < 0.45) { const [wx, wy] = P((u + 0.5) * st, (v + 0.5) * st); ctx.fillStyle = R() < 0.5 ? 'rgba(54,242,255,0.9)' : 'rgba(255,230,160,0.9)'; ctx.fillRect(F.X(wx) - 1, F.Y(wy) - 1, 2, 2); }
    }
    ctx.beginPath();
    for (let u = -10; u <= 10; u++) { const A = P(u * st, -8 * st), B = P(u * st, 8 * st); ctx.moveTo(F.X(A[0]), F.Y(A[1])); ctx.lineTo(F.X(B[0]), F.Y(B[1])); }
    for (let v = -8; v <= 8; v++) { const A = P(-10 * st, v * st), B = P(10 * st, v * st); ctx.moveTo(F.X(A[0]), F.Y(A[1])); ctx.lineTo(F.X(B[0]), F.Y(B[1])); }
    ctx.lineWidth = 0.9 * s; ctx.strokeStyle = 'rgba(255,120,200,0.32)'; ctx.stroke();
    ctx.restore();
  }
  // the docks: container stacks in the yard, cranes on the quay
  {
    const R = rng(5), cols = ['rgba(255,122,60,0.7)', 'rgba(46,230,208,0.6)', 'rgba(255,63,164,0.6)', 'rgba(255,211,106,0.6)'];
    for (let n = 0; n < 70; n++) {
      const x = 3500 + R() * 1700, y = 1800 + R() * 1900; if (!inPoly(LAND, x, y) || heightAt(x, y) > 30) continue;
      const w = px(140), h = px(45); ctx.fillStyle = cols[Math.floor(R() * cols.length)]; ctx.fillRect(F.X(x) - w / 2, F.Y(y) - h / 2, Math.max(2, w), Math.max(1.2, h));
    }
    ctx.strokeStyle = 'rgba(255,190,120,0.85)'; ctx.lineWidth = 1.3 * s;
    for (const y of [1950, 2600, 3200, 3900]) { const x = 5250 + (y - 2600) * 0.12, X = F.X(x), Y = F.Y(y), L = Math.max(7, px(240)); ctx.beginPath(); ctx.moveTo(X - 3, Y - 3); ctx.lineTo(X + L, Y - 3); ctx.moveTo(X, Y + 3); ctx.lineTo(X, Y - 6); ctx.moveTo(X + 4, Y + 3); ctx.lineTo(X + 4, Y - 6); ctx.stroke(); }
  }
  // the caldera: the crater's glow, its lake, cinder cones
  {
    const X = F.X(CRATER.x), Y = F.Y(CRATER.y), g = ctx.createRadialGradient(X, Y, 0, X, Y, px(CRATER.r * 2.4));
    g.addColorStop(0, 'rgba(255,200,90,0.85)'); g.addColorStop(0.3, 'rgba(255,90,40,0.55)'); g.addColorStop(1, 'rgba(255,60,30,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(X, Y, px(CRATER.r * 2.4), 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(X, Y, px(CRATER.r), 0, Math.PI * 2); ctx.lineWidth = 1.6 * s; ctx.strokeStyle = 'rgba(255,150,80,0.9)'; ctx.stroke();
    for (const [cx, cy] of [[14300, 2050], [16300, 900], [14200, 700], [16150, 2050]]) { ctx.beginPath(); ctx.arc(F.X(cx), F.Y(cy), Math.max(2.5, px(110)), 0, Math.PI * 2); ctx.fillStyle = 'rgba(30,14,24,0.9)'; ctx.fill(); ctx.lineWidth = 1.2 * s; ctx.strokeStyle = 'rgba(255,110,50,0.8)'; ctx.stroke(); }
  }
  // the rivers (the lava one in orange)
  for (const r of RIVERS) { poly(ctx, F, r.pts, false); glowLine(ctx, [5 * s, 2 * s], r.lava ? '#ff7a2a' : '#3aa8ff', r.lava ? [0.3, 0.95] : [0.12, 0.55]); }
  // the storm: a slow spiral of cloud with the lightning in it, and the aurora over the skyway
  {
    const X = F.X(STORM.x), Y = F.Y(STORM.y), Rr = px(STORM.r), g = ctx.createRadialGradient(X, Y, 0, X, Y, Rr * 1.15);
    g.addColorStop(0, 'rgba(70,80,140,0.55)'); g.addColorStop(0.7, 'rgba(50,50,110,0.35)'); g.addColorStop(1, 'rgba(40,30,90,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(X, Y, Rr * 1.15, 0, Math.PI * 2); ctx.fill();
    for (let arm = 0; arm < 3; arm++) {
      ctx.beginPath();
      for (let t = 0; t <= 1; t += 0.02) { const ang = arm * 2.09 + t * 4.2, rr = Rr * (0.15 + 0.85 * t), x = X + Math.cos(ang) * rr, y = Y + Math.sin(ang) * rr * 0.92; if (t === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
      ctx.lineWidth = Math.max(2, Rr * 0.09); ctx.strokeStyle = 'rgba(150,160,230,0.16)'; ctx.stroke();
    }
    const R = rng(9);
    for (const [bx, by] of [[-0.45, -0.2], [0.35, 0.3], [0.1, -0.55], [-0.2, 0.5]]) {
      let x = X + bx * Rr, y = Y + by * Rr; ctx.beginPath(); ctx.moveTo(x, y);
      for (let n = 0; n < 4; n++) { x += (R() - 0.5) * Rr * 0.2; y += Rr * 0.09; ctx.lineTo(x, y); }
      ctx.lineWidth = 1.1 * s; ctx.strokeStyle = 'rgba(220,215,255,0.8)'; ctx.stroke();
    }
    const sky = ROADS.find((r) => r.id === 'skyway'), pts = roadPts(sky);
    for (let band = 0; band < 3; band++) {
      ctx.beginPath(); pts.forEach(([x, y], i) => { const X2 = F.X(x) + band * 3, Y2 = F.Y(y) - 10 * s - band * 5 * s; if (i) ctx.lineTo(X2, Y2); else ctx.moveTo(X2, Y2); });
      ctx.lineWidth = (9 - band * 2) * s; ctx.strokeStyle = band === 1 ? 'rgba(160,110,255,0.1)' : 'rgba(90,255,200,0.08)'; ctx.stroke();
    }
  }
  // the roads: a dark casing, then the colour of the kind; bridges paler, tunnels dashed; the skyway last, over it all
  const KIND = { freeway: ['#ff6fb8', 3.1, 0.9], arterial: ['#f1e6ff', 1.9, 0.72], local: ['#c9b6ff', 1.2, 0.5], sky: ['#5affc8', 3.2, 0.95] };
  const line = (r) => { const p = roadPts(r); if (r.loop) p.push(p[0]); return p; }; // a loop road ends where it began
  const roadLine = (r, kind, from, to) => {
    const pts = line(r).slice(from, to + 1), [col, w, a] = KIND[kind === 'bridge' || kind === 'tunnel' ? r.kind : kind] || KIND.arterial;
    poly(ctx, F, pts, false);
    ctx.setLineDash(kind === 'tunnel' ? [3 * s, 3 * s] : []);
    if (kind !== 'tunnel') { ctx.lineWidth = (w + 2.4) * s; ctx.strokeStyle = 'rgba(8,4,18,0.75)'; ctx.stroke(); }
    if (kind === 'bridge') { ctx.lineWidth = (w + 1.6) * s; ctx.strokeStyle = 'rgba(190,240,255,0.55)'; ctx.stroke(); }
    if (kind === 'sky') { ctx.lineWidth = (w + 7) * s; ctx.strokeStyle = 'rgba(90,255,200,0.12)'; ctx.stroke(); ctx.lineWidth = (w + 3) * s; ctx.strokeStyle = 'rgba(90,255,200,0.25)'; ctx.stroke(); }
    ctx.lineWidth = w * s; ctx.strokeStyle = rgba(col, kind === 'tunnel' ? a * 0.6 : a); ctx.stroke();
    if (kind === 'sky') { ctx.setLineDash([2 * s, 6 * s]); ctx.lineWidth = 1 * s; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.stroke(); }
    ctx.setLineDash([]);
  };
  const order = ['local', 'arterial', 'freeway', 'sky'];
  for (const kind of order) for (const r of ROADS) {
    if (r.kind !== kind) continue;
    // the road in pieces: its own kind between the spans, each span its own
    const last = line(r).length - 1, cuts = (r.spans || []).slice().sort((a, b) => a.from - b.from);
    let i = 0;
    for (const sp of cuts) { if (sp.from > i) roadLine(r, r.kind, i, sp.from); roadLine(r, sp.kind, sp.from, sp.to); i = sp.to; }
    if (i < last) roadLine(r, r.kind, i, last);
  }
  // the bay bridge's two towers and its cables
  {
    const r = ROADS.find((q) => q.id === 'baybridge'), [a, b] = roadPts(r).slice(1), t1 = [a[0] + (b[0] - a[0]) * 0.3, a[1]], t2 = [a[0] + (b[0] - a[0]) * 0.7, a[1]];
    ctx.beginPath(); ctx.moveTo(F.X(a[0]), F.Y(a[1])); ctx.quadraticCurveTo(F.X((a[0] + t1[0]) / 2), F.Y(a[1]) + 6 * s, F.X(t1[0]), F.Y(t1[1]) - 6 * s);
    ctx.quadraticCurveTo(F.X((t1[0] + t2[0]) / 2), F.Y(a[1]) + 10 * s, F.X(t2[0]), F.Y(t2[1]) - 6 * s); ctx.quadraticCurveTo(F.X((t2[0] + b[0]) / 2), F.Y(a[1]) + 6 * s, F.X(b[0]), F.Y(b[1]));
    ctx.lineWidth = 1 * s; ctx.strokeStyle = 'rgba(190,240,255,0.7)'; ctx.stroke();
    for (const t of [t1, t2]) { ctx.fillStyle = 'rgba(220,250,255,0.95)'; ctx.fillRect(F.X(t[0]) - 1.5 * s, F.Y(t[1]) - 7 * s, 3 * s, 10 * s); }
  }
  // every course's own road, where it lies, in its district's colour (a course still shut: grey and dashed)
  for (const c of COURSES) {
    const pts = placeCourse(c); if (!pts) continue;
    const shut = S.C[c.id], tint = REGION_TINT[c.region];
    poly(ctx, F, pts); ctx.lineWidth = 3.4 * s; ctx.strokeStyle = 'rgba(8,4,18,0.65)'; ctx.stroke();
    ctx.setLineDash(shut ? [2.5 * s, 2.5 * s] : []); ctx.lineWidth = 1.5 * s; ctx.strokeStyle = shut ? 'rgba(200,190,230,0.45)' : tint; ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(F.X(pts[0][0]), F.Y(pts[0][1]), 1.9 * s, 0, Math.PI * 2); ctx.fillStyle = shut ? 'rgba(220,210,240,0.5)' : '#fff'; ctx.fill();
  }
  // the landmarks
  for (const d of DISTRICTS) landmark(ctx, d.landmark, F.X(d.landmarkAt[0]), F.Y(d.landmarkAt[1]), s, REGION_TINT[d.id]);
  // the proving grounds' lot
  { const pg = PLACES.find((q) => q.id === 'proving'); if (pg && pg.lot) { poly(ctx, F, pg.lot); ctx.fillStyle = 'rgba(54,242,255,0.12)'; ctx.fill(); ctx.setLineDash([3 * s, 3 * s]); ctx.lineWidth = 1.2 * s; ctx.strokeStyle = 'rgba(54,242,255,0.7)'; ctx.stroke(); ctx.setLineDash([]); } }
  // locked districts: dimmed under a dark veil, a dashed grey edge
  for (const d of DISTRICTS) {
    if (!S.D[d.id].lock) continue;
    poly(ctx, F, d.poly); ctx.fillStyle = 'rgba(7,4,16,0.66)'; ctx.fill();
    ctx.setLineDash([4 * s, 4 * s]); ctx.lineWidth = 1.2 * s; ctx.strokeStyle = 'rgba(190,180,220,0.4)'; ctx.stroke(); ctx.setLineDash([]);
  }
  // open districts: the edge in neon
  for (const d of DISTRICTS) { if (S.D[d.id].lock) continue; poly(ctx, F, d.poly); glowLine(ctx, [8 * s, 3.2 * s, 1.4 * s], REGION_TINT[d.id], [0.1, 0.3, 0.9]); }
  // a soft dark round the screen's edge, so the eye rests on the city
  const vg = ctx.createRadialGradient(F.W / 2, F.H / 2, Math.min(F.W, F.H) * 0.45, F.W / 2, F.H / 2, Math.hypot(F.W, F.H) * 0.62);
  vg.addColorStop(0, 'rgba(5,2,12,0)'); vg.addColorStop(1, 'rgba(5,2,12,0.5)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, F.W, F.H);
}
const inPoly = (pts, x, y) => { let a = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) a = !a; } return a; };

// the landmarks, small and in the district's colour
function landmark(ctx, kind, X, Y, s, tint) {
  const u = 1.15 * s;
  ctx.save(); ctx.translate(X, Y); ctx.scale(u, u); ctx.lineWidth = 1.6; ctx.strokeStyle = tint; ctx.fillStyle = 'rgba(10,5,22,0.85)'; ctx.lineJoin = 'round';
  const path = (d) => { const p = new Path2D(d); ctx.fill(p); ctx.stroke(p); };
  if (kind === 'lighthouse') { path('M-3 4L-2 -9h4l1 13z'); ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.arc(0, -11, 2.2, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(255,246,200,0.5)'; ctx.beginPath(); ctx.moveTo(2, -11); ctx.lineTo(16, -15); ctx.moveTo(2, -11); ctx.lineTo(16, -7); ctx.stroke(); }
  else if (kind === 'arch') { path('M-9 5V-3C-9 -9 9 -9 9 -3V5H5V-2C5 -5 -5 -5 -5 -2V5z'); }
  else if (kind === 'sawmill') { path('M-8 5V-3L0 -8L8 -3V5z'); ctx.beginPath(); ctx.arc(0, 0, 3.2, 0, 7); ctx.stroke(); for (let a = 0; a < 8; a++) { ctx.beginPath(); ctx.moveTo(Math.cos(a * 0.785) * 3.2, Math.sin(a * 0.785) * 3.2); ctx.lineTo(Math.cos(a * 0.785 + 0.3) * 4.6, Math.sin(a * 0.785 + 0.3) * 4.6); ctx.stroke(); } }
  else if (kind === 'tower') { path('M-2 6L-1 -14h2l1 20z'); path('M-4 -6h8v-3h-8z'); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -16, 1.6, 0, 7); ctx.fill(); }
  else if (kind === 'observatory') { path('M-7 5V0h14v5z'); path('M-6 0C-6 -8 6 -8 6 0z'); ctx.beginPath(); ctx.moveTo(1, -6); ctx.lineTo(6, -11); ctx.stroke(); }
  else if (kind === 'gate') { path('M-9 6V-6C-9 -14 9 -14 9 -6V6H6V-5C6 -10 -6 -10 -6 -5V6z'); ctx.fillStyle = '#5affc8'; ctx.beginPath(); ctx.arc(0, -13, 1.6, 0, 7); ctx.fill(); }
  ctx.restore();
}

// ---- the hit areas (an SVG of the districts' shapes) and the plates' places
function hits(svg, F, S) {
  svg.setAttribute('viewBox', `0 0 ${F.W} ${F.H}`); svg.setAttribute('width', F.W); svg.setAttribute('height', F.H);
  const pts = (P) => P.map(([x, y]) => F.X(x).toFixed(1) + ',' + F.Y(y).toFixed(1)).join(' ');
  svg.innerHTML = DISTRICTS.map((d) => { const st = S.D[d.id]; return `<polygon class="chit${st.lock ? ' locked' : ''}${st.cur ? ' cur' : ''}" data-act="${st.lock ? 'citylock' : 'region'}" data-region="${d.id}" points="${pts(d.poly)}" style="--tint:${REGION_TINT[d.id]}"/>`; }).join('');
}
function placePlates(el, F) {
  const at = {}; for (const d of DISTRICTS) at[d.id] = d.label; for (const pl of PLACES) at[pl.id] = pl.label;
  const R = [];
  for (const b of el.querySelectorAll('.cplate')) {
    const p = at[b.dataset.k]; if (!p) continue;
    const w = b.offsetWidth, h = b.offsetHeight;
    R.push({ b, x: F.X(p[0]) - w / 2, y: F.Y(p[1]) - h / 2, w, h });
  }
  // keep them apart and on the screen: a few passes pushing overlapping pairs apart along the shorter way out
  const clamp = (r) => { r.x = Math.min(Math.max(r.x, F.safe.l), F.safe.r - r.w); r.y = Math.min(Math.max(r.y, F.safe.t), F.safe.b - r.h); };
  const head = el.querySelector('.cmhead'), foot = el.querySelector('.cmfoot .btn');
  const fixed = [head, foot].filter(Boolean).map((e) => { const a = e.getBoundingClientRect(), o = el.getBoundingClientRect(); return { x: a.left - o.left - 3, y: a.top - o.top - 3, w: a.width + 6, h: a.height + 6, fixed: true }; });
  for (let pass = 0; pass < 24; pass++) {
    let moved = false;
    for (const r of R) clamp(r);
    const all = R.concat(fixed);
    for (let i = 0; i < R.length; i++) for (let j = 0; j < all.length; j++) {
      const a = R[i], b = all[j]; if (a === b || (j < R.length && j <= i)) continue;
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) + 3, oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) + 3;
      if (ox <= 0 || oy <= 0) continue;
      moved = true;
      const push = b.fixed ? 1 : 0.5;
      if (oy <= ox) { const dir = a.y + a.h / 2 < b.y + b.h / 2 ? -1 : 1; a.y += dir * oy * push; if (!b.fixed) b.y -= dir * oy * 0.5; }
      else { const dir = a.x + a.w / 2 < b.x + b.w / 2 ? -1 : 1; a.x += dir * ox * push; if (!b.fixed) b.x -= dir * ox * 0.5; }
    }
    if (!moved) break;
  }
  for (const r of R) { clamp(r); r.b.style.left = r.x.toFixed(1) + 'px'; r.b.style.top = r.y.toFixed(1) + 'px'; }
}
function placePins(el, F) {
  for (const d of DISTRICTS) { const pin = el.querySelector(`[data-k="boss-${d.id}"]`); if (pin) { pin.style.left = F.X(d.boss[0]).toFixed(1) + 'px'; pin.style.top = F.Y(d.boss[1]).toFixed(1) + 'px'; } }
}

// ---- put it on the screen (after cityHtml is in the DOM), and again whenever the screen changes size
export function mountCity(ui) {
  const el = ui.el.querySelector('.citymap'); if (!el) return;
  const S = stateOf(ui);
  const lay = () => {
    if (!el.isConnected) { removeEventListener('resize', onR); return; }
    const F = fitOf(el); if (F.W < 10 || F.H < 10) return;
    el.style.setProperty('--k', F.k.toFixed(5));
    draw(el.querySelector('.cmart'), F, S); hits(el.querySelector('.cmhit'), F, S); placePins(el, F); placePlates(el, F);
    el.classList.add('ready');
  };
  let t = 0; const onR = () => { clearTimeout(t); t = setTimeout(lay, 60); };
  addEventListener('resize', onR);
  lay();
  if (!still()) for (const b of el.querySelectorAll('.cplate')) b.classList.add('rise');
}
// a locked district's tap: its padlock shakes (and the plate's own press), nothing opens
export function shake(ui, id) {
  const b = ui.el.querySelector(`.cplate[data-k="${id}"]`); if (!b) return;
  b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
}
