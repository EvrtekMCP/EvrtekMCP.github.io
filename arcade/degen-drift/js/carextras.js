// DEGEN DRIFT: what stands on a car and in it (11-28 (9), ruling 47): the exhausts, the diffuser and the splitter, the wing,
// the mirrors, the scoop, and the cabin's inside (seats, dash, wheel), seen through the glass. The numbers are carbodies.js's.
import { clamp, lerp, add3, unit, cross } from './cargeo.js?v=1.2.8';
import { BLACK, DEEP, SLAT, METAL, rgb } from './cardetails.js?v=1.2.8';

// a closed section swept along: rows of points; its two ends closed flat
function caps(G, rows, col, refA, refB) {
  for (const [r, ref] of [[rows[0], refA], [rows[rows.length - 1], refB]]) {
    if (!ref) continue; const p = r.slice(0, -1), c = [0, 1, 2].map((j) => p.reduce((s, q) => s + q[j], 0) / p.length);
    let a = [0, 0, 0]; for (let k = 0; k < p.length; k++) a = add3(a, cross([p[k][0] - c[0], p[k][1] - c[1], p[k][2] - c[2]], [p[(k + 1) % p.length][0] - c[0], p[(k + 1) % p.length][1] - c[1], p[(k + 1) % p.length][2] - c[2]]));
    G.fan(c, p, a[0] * ref[0] + a[1] * ref[1] + a[2] * ref[2] < 0, col);
  }
}

// ---------------------------------------------------------------- the tail: pipes, diffuser; the nose: splitter
// a pipe: a rolled lip, a bore that goes dark. Returns where its flame burns (left and right)
export function exhausts(W) {
  const { S, B } = W, E = B.exhaust, tips = [], quad = E.x.length > 1, seg = quad ? 14 : 18;
  for (const x0 of E.x) {
    const z = S.rearAt(x0, E.y + E.r + 0.03), zt = Math.min(z, S.zR + 0.15) - 0.065, r = E.r;
    W.both(() => {
      const prof = [[r * 0.9, 0.21, 0.3], [r * 0.95, 0.06, METAL * 0.8], [r, 0.028, METAL], [r * 1.07, 0.012, METAL], [r * 1.07, 0.0, METAL], [r * 0.98, -0.004, METAL], [r * 0.86, 0.002, METAL * 0.6], [r * 0.83, 0.012, 0.16], [r * 0.8, 0.034, DEEP * 0.5]];
      const rows = prof.map(([q, d]) => { const row = []; for (let m = 0; m <= seg; m++) { const a = m / seg * Math.PI * 2; row.push([x0 + Math.cos(a) * q, E.y + Math.sin(a) * q, zt + 0.02 + d]); } return row; });
      W.trim.grid(rows, false, (k) => prof[k][2]);
      W.trim.fan([x0, E.y, zt + 0.054], rows[rows.length - 1].slice(0, seg), false, DEEP * 0.4);
    });
    for (const s of [1, -1]) tips.push([s * x0, E.y, zt - 0.01]);
  }
  return tips;
}
// the diffuser: a ramp from under the car up to the bumper, its side walls, and fins with a thickness
export function diffuser(W) {
  const { S, B } = W, d = B.diffuser; if (!d) return;
  const yTop = d.y1, zE = (x) => { const h = W.skin.near('rear', x, yTop, 0, yTop); return (h ? h.p[2] : S.zR) - 0.012; };
  const zI = S.zR + 0.62, yI = Math.min(d.y0, S.bot(zI)) - 0.004, ramp = (x, t) => { const z1 = zE(x), z = lerp(zI, z1, t); return [x, lerp(yI, yTop, t * t * (1.25 - 0.25 * t)), z]; };
  // (the bumper is cut away over it)
  const keep = W.set; W.set = W.open; W.hole('rear', [[-d.x, -0.05], [d.x, -0.05], [d.x, d.y1], [-d.x, d.y1]], false); W.set = keep;
  const xs = []; for (let i = 0; i <= 8; i++) xs.push(lerp(-d.x, d.x, i / 8));
  W.trim.grid(xs.map((x) => [0, 0.3, 0.55, 0.78, 1].map((t) => ramp(x, t))), false, (i, m) => [DEEP, DEEP, BLACK * 0.8, BLACK, BLACK][m]);
  // the lip over it
  W.trim.gridTo(xs.map((x) => { const p = ramp(x, 1); return [[x, yTop, p[2]], [x, yTop + 0.004, p[2] - 0.012], [x, yTop + 0.02, p[2] - 0.008], [x, yTop + 0.026, p[2] + 0.012]]; }), [0, 0.3, -1], () => BLACK);
  const low = (t) => lerp(yI - 0.006, d.y0 + 0.01, t);
  const plate = (x, th) => { // a fin: its lower edge runs back level, its back edge rakes up to the lip
    const p = [ramp(x, 0.12), ramp(x, 0.4), ramp(x, 0.7), ramp(x, 1)], b = ramp(x, 1), pts = [...p, [x, d.y0 + 0.05, b[2] - 0.018], [x, low(1) + 0.012, b[2] + 0.02], [x, low(0.9), b[2] + 0.06], [x, low(0.2), zI - 0.04]];
    W.trim.plate(pts.map((q) => [q[0] - th / 2, q[1], q[2]]), [th, 0, 0], BLACK, 0.004);
  };
  W.both(() => plate(d.x, 0.018));
  // (a fin that would stand in a pipe's mouth steps aside)
  for (let k = 0; k < d.fins; k++) { let x = lerp(-d.x * 0.74, d.x * 0.74, k / Math.max(1, d.fins - 1)); for (const e of B.exhaust.x) { const c = Math.sign(x) * e, r = B.exhaust.r + 0.026; if (x && Math.abs(x - c) < r) x = c - Math.sign(x) * r; } plate(x, 0.013); }
}
// a blade under the nose, its front edge a few centimetres proud of the bumper, rounded, its ends turned up
export function splitter(W) {
  const p = W.B.splitter; if (!p) return; const S = W.S, rows = [];
  for (let i = 0; i <= 18; i++) { const x = lerp(-p.w, p.w, i / 18), h = W.skin.near('front', x, p.y + 0.09, x * 0.9, p.y + 0.14), zf = clamp((h ? h.p[2] : S.frontAt(x, p.y + 0.09)) + 0.05, p.z1 + 0.12, p.z0), q = Math.abs(i - 9) / 9, up = q > 0.86 ? 0.016 * (q - 0.86) / 0.14 : 0; rows.push([[x, p.y + 0.014 + up, Math.max(p.z1, zf - 0.25)], [x, p.y + 0.012 + up, zf - 0.016], [x, p.y + 0.009 + up, zf - 0.002], [x, p.y + 0.003 + up, zf], [x, p.y - 0.003 + up, zf - 0.012], [x, p.y - 0.002, p.z1]]); }
  W.trim.gridTo(rows, [0, 1, 0], (i, m) => (m === 2 || m === 3 ? SLAT : BLACK));
}

// ---------------------------------------------------------------- the wing
// an aerofoil's section, a rounded leading edge to a thin trailing edge: [along the chord 0..1, up -1..1]
const FOIL = [[0, 0], [0.02, 0.5], [0.09, 0.9], [0.28, 1.06], [0.6, 0.86], [1, 0.34], [1.005, 0.05], [0.6, -0.5], [0.25, -0.78], [0.07, -0.66], [0.015, -0.32], [0, 0]];
export function wing(W) {
  const { S, B } = W, g = B.wing; if (!g) return;
  const into = g.paint ? W.paint : W.trim, wc = g.paint ? 1 : BLACK, chord = g.z0 - g.z1, zm = (g.z0 + g.z1) / 2, ym = (g.y0 + g.y1) / 2;
  if (g.t === 'lip') { lipWing(W, g, into, wc); return; }
  const foil = (x, zl, zt, yl, yt, th) => FOIL.map(([c, u]) => [x, lerp(yl, yt, c) + u * th * 0.55, lerp(zl, zt, c)]);
  const rows = [];
  // (the span a little bowed: the ends a centimetre lower and swept a little, as a moulded wing is)
  for (let i = 0; i <= 6; i++) { const t = i / 6 * 2 - 1, b = t * t, x = t * g.span; rows.push(foil(x, g.z0 - 0.012 * b, g.z1 + 0.004 * b, g.y0 - 0.008 * b, g.y1 - 0.006 * b, g.th)); }
  into.gridTo(rows, [0, 0.2, 1], () => wc); caps(into, rows, wc, [-1, 0, 0], [1, 0, 0]);
  // a small upright lip along the trailing edge
  into.gridTo(rows.map((r) => { const p = r[5]; return [[p[0], p[1] - 0.004, p[2] + 0.002], [p[0], p[1] + 0.018, p[2] - 0.001], [p[0], p[1] + 0.018, p[2] - 0.007], [p[0], p[1] - 0.012, p[2] - 0.004]]; }), [0, 0, 1], () => wc);
  if (g.plates) W.both(() => {
    const x = g.span - 0.004, r = 0.02, P = [[g.z0 + 0.02, g.y0 + 0.03], [g.z1 - 0.02, g.y1 + 0.05], [g.z1 - 0.02, g.y1 - 0.11], [g.z0 + 0.06, g.y0 - 0.09]], pts = [];
    P.forEach((p, k) => { const a = P[(k + 3) % 4], b = P[(k + 1) % 4], to = (q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = Math.min(0.4, r / l); return [lerp(p[0], q[0], t), lerp(p[1], q[1], t)]; }, u = to(a), v = to(b); pts.push(u, [(u[0] + v[0] + p[0] * 2) / 4, (u[1] + v[1] + p[1] * 2) / 4], v); });
    (g.plateCol ? W.livery : into).plate(pts.map(([z, y]) => [x, y, z]), [0.018, 0, 0], g.plateCol ? rgb(g.plateCol) : wc, 0.005);
  });
  for (const x0 of g.stands || []) W.both(() => {
    if (g.t === 'swan') { // a swan neck: from the deck up and over, hanging the wing from above
      const zb = g.z0 + 0.06, yb = S.topAt(zb, x0) - 0.02, zt = zm - 0.01, yw = lerp(g.y0, g.y1, (g.z0 - zt) / chord) + g.th * 0.5, yt = yw + 0.055, th = 0.02;
      // its centre line: up from the deck, forward of the wing, round over the leading edge and down onto its back
      const C = [[zb + 0.0, yb, 0.075], [zb - 0.005, lerp(yb, yt, 0.3), 0.055], [zb - 0.015, lerp(yb, yt, 0.62), 0.045], [g.z0 + 0.03, lerp(yb, yt, 0.88), 0.042], [g.z0 - 0.015, yt - 0.004, 0.04], [lerp(g.z0, zt, 0.6), yt, 0.034], [zt, yt - 0.016, 0.024], [zt - 0.022, yw + 0.016, 0.014]];
      const rr = C.map(([z, y, w], k) => { const a = C[Math.max(0, k - 1)], b = C[Math.min(C.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], at = (q, x) => [x0 + x, y + n[1] * q, z + n[0] * q]; return [at(w, 0), at(w * 0.6, th / 2), at(-w * 0.6, th / 2), at(-w, 0), at(-w * 0.6, -th / 2), at(w * 0.6, -th / 2), at(w, 0)]; });
      W.trim.gridTo(rr, [1, 0, 0.3], () => BLACK);
    } else {
      const yb = S.topAt(zm, x0) - 0.02, yt = ym, G = g.t === 'duck' ? into : W.trim, col = g.t === 'duck' ? wc : BLACK, lean = 0.035, th = 0.024;
      const sec = (y, t) => { const L = lerp(0.085, 0.06, t), z = zm + 0.04 - lean * t; return [[1, 0], [0.72, 1], [0, 1.15], [-0.6, 0.85], [-1, 0], [-0.6, -0.85], [0, -1.15], [0.72, -1], [1, 0]].map(([a, b]) => [x0 + b * th / 2 * lerp(1.25, 1, t), y, z + a * L]); };
      G.gridTo([0, 0.12, 0.5, 1].map((t) => sec(lerp(yb, yt, t), t)), [1, 0, 1], () => col);
    }
  });
}
// a lip rising out of the deck across the tail: it follows the tail's own curve, its edge is rounded, and it dies away at the
// ends
function lipWing(W, g, into, wc) {
  const S = W.S, n = 18, rows = [], z0 = S.rearAt(0, g.y0 - 0.05), tall = g.y1 - S.topAt(g.z1 + 0.03, 0) > 0.07;
  const sec = (x) => {
    const q = Math.abs(x / g.span), k = 1 - Math.pow(clamp((q - 0.6) / 0.4, 0, 1), 1.6) * 0.97, sh = clamp(S.rearAt(x, g.y0 - 0.05) - z0, 0, 0.12);
    const zf = g.z0 + sh * 0.5, zb = Math.max(g.z1 + sh, S.rearAt(x, S.topAt(g.z1 + sh + 0.05, x) - 0.02) - 0.006), deck = (z) => S.topAt(z, x), yf = deck(zf + 0.02), yB = deck(zb + 0.02), yE = Math.max(yB + 0.004, lerp(yB + 0.006, g.y1, k));
    // (one that stands clear of the deck is a blade: its underside runs back forward to its foot)
    if (tall) return [[x, yf - 0.006, zf + 0.03], [x, lerp(yf, yE, 0.22), lerp(zf, zb, 0.36)], [x, lerp(yf, yE, 0.62), lerp(zf, zb, 0.72)], [x, yE - 0.002, zb + 0.008], [x, yE, zb], [x, yE - 0.008, zb - 0.005], [x, yE - g.th * Math.max(k, 0.3), zb + 0.006], [x, lerp(yf, yE, 0.42) - g.th * 0.8, lerp(zf, zb, 0.5)], [x, yf - 0.02, zf - 0.03]];
    return [[x, yf - 0.006, zf + 0.03], [x, lerp(yf, yE, 0.22), lerp(zf, zb, 0.36)], [x, lerp(yf, yE, 0.62), lerp(zf, zb, 0.72)], [x, yE - 0.002, zb + 0.008], [x, yE, zb], [x, yE - 0.008, zb - 0.005], [x, yE - g.th * k, zb + 0.004], [x, Math.min(yB - 0.012, yE - g.th * k - 0.004), zb + 0.045]];
  };
  for (let i = 0; i <= n; i++) rows.push(sec((i / n * 2 - 1) * g.span));
  into.gridTo(rows, [0, 1, 0], () => wc);
  // (a stripe that comes to it from the deck goes over it)
  for (const l of W.B.livery || []) if (l.t === 'top' && l.z1 < g.z0 && l.x0 > 0) W.both(() => W.livery.gridTo([l.x0, l.x1].map((x) => { const p = sec(x).slice(0, 7); p[0] = [x, S.topAt(g.z0 + 0.02, x) + 0.003, g.z0 + 0.02]; return p.map(([a, y, z], k) => [a, y + (k < 5 ? 0.003 : 0), z - (k > 3 ? 0.003 : 0)]); }), [0, 1, 0], () => rgb(l.col)));
}

// ---------------------------------------------------------------- mirrors, scoop
// a mirror: a rounded housing (painted) on a curved stalk, with its glass
export function mirrors(W) {
  const { S, B } = W, C = B.cabin, mz = C.screen - 0.45 * (C.screen - C.roofF) - 0.2, my = S.belt(mz) + 0.05, mx = S.halfAt(mz, S.belt(mz) - 0.02);
  W.both(() => {
    const cx = mx + 0.085, cy = my + 0.008, n = 14, sq = (c, p) => Math.sign(c) * Math.pow(Math.abs(c), p);
    const ring = (z, w, h, dx = 0, dy = 0) => { const r = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; r.push([cx + dx + sq(Math.cos(a), 0.62) * w + (z - mz) * 0.18, cy + dy + sq(Math.sin(a), 0.62) * h, z]); } return r; };
    W.paint.gridTo([ring(mz + 0.068, 0.004, 0.003, -0.012, 0.004), ring(mz + 0.06, 0.034, 0.018, -0.008, 0.003), ring(mz + 0.036, 0.056, 0.032, -0.003), ring(mz, 0.067, 0.039), ring(mz - 0.034, 0.069, 0.04), ring(mz - 0.044, 0.066, 0.037), ring(mz - 0.043, 0.06, 0.031)], [0, 1, 0.5], (k) => (k === 6 ? 0.2 : 1));
    W.trim.grid([ring(mz - 0.043, 0.061, 0.032), ring(mz - 0.036, 0.055, 0.027), ring(mz - 0.036, 0, 0)], false, (k) => [BLACK, METAL * 0.7, METAL * 0.8][k]);
    const st = (t) => { const x = lerp(mx - 0.03, cx - 0.03, t), y = lerp(my - 0.045, my - 0.026, t) - Math.sin(t * Math.PI) * 0.008, w = lerp(0.04, 0.026, t), h = lerp(0.017, 0.012, t); return [[x, y, mz + w], [x, y + h, mz + w * 0.4], [x, y + h, mz - w * 0.5], [x, y, mz - w], [x, y - h, mz - w * 0.4], [x, y - h, mz + w * 0.5], [x, y, mz + w]]; };
    W.trim.grid([0, 0.5, 1].map(st), false, () => BLACK);
  });
}
// the scoop: a rounded moulding on the bonnet, its mouth a lip round a dark throat (with butterflies in a big one), its
// back drawn down into the bonnet
export function scoop(W) {
  const p = W.B.scoop; if (!p) return; const S = W.S, big = p.w >= 0.25;
  const yb = (z, x) => S.topAt(z, x) - 0.012, top = Math.max(S.topAt(p.z0, 0), S.topAt(p.z1, 0)) + p.h, L = p.z0 - p.z1;
  const yt = (t) => lerp(top - 0.014, top, clamp(t / 0.5, 0, 1)) - Math.pow(clamp((t - 0.55) / 0.45, 0, 1), 2) * p.h * 0.42;
  const sec = (z, t, w, inset = 0) => { const y1 = yt(t) - inset, ww = w - inset, pts = [[ww + 0.02, yb(z, ww + 0.02)], [ww + 0.004, lerp(yb(z, ww), y1, 0.3)], [ww - 0.004, lerp(yb(z, ww), y1, 0.72)], [ww - 0.016, y1 - 0.012], [ww - 0.042, y1 - 0.002], [ww * 0.45, y1 + 0.004], [0, y1 + 0.006]]; return [...pts.map(([x, y]) => [x, y, z]), ...pts.slice(0, -1).reverse().map(([x, y]) => [-x, y, z])]; };
  const W0 = (t) => p.w * (1 - 0.1 * t);
  const st = [0, 0.03, 0.12, 0.35, 0.62, 0.84, 1], rows = st.map((t) => sec(p.z0 - t * L, t, W0(t)));
  W.paint.gridTo(rows, [0, 1, 0], () => 1);
  // its back: sloping down into the bonnet
  const last = rows[rows.length - 1], back = last.map(([x, y, z]) => [x * 0.94, Math.min(y, yb(z - 0.05, x * 0.94)), z - 0.07]);
  W.paint.gridTo([last, last.map(([x, y, z]) => [x * 0.985, lerp(y, yb(z, x), 0.18), z - 0.018]), back], [0, 0.4, -1], () => 1);
  // the mouth: a rolled lip, then the throat
  const lip = sec(p.z0 + 0.008, 0, p.w, 0.008), inn = sec(p.z0 + 0.002, 0, p.w, 0.02), thr = sec(p.z0 - 0.13, 0.3, p.w, 0.026);
  const flo = (r, d) => r.map(([x, y, z]) => [x, Math.max(y, S.topAt(z, x) + d), z]);
  W.paint.gridTo([rows[0], lip, flo(inn, 0.012)], [0, 0.3, 1], () => 1);
  W.trim.grid([flo(inn, 0.012), flo(thr, 0.012)], false, (k) => (k ? DEEP * 0.4 : DEEP));
  W.trim.fan([0, (top + S.topAt(p.z0 - 0.13, 0)) / 2, p.z0 - 0.13], flo(thr, 0.012), false, DEEP * 0.4);
  // the throat's floor
  W.trim.grid([[p.w - 0.02, p.z0 + 0.004], [p.w - 0.03, p.z0 - 0.13]].map(([x, z]) => [[x, S.topAt(z, x) + 0.013, z], [0, S.topAt(z, 0) + 0.013, z], [-x, S.topAt(z, x) + 0.013, z]]), false, () => DEEP);
  if (big) for (const x of [-p.w * 0.58, 0, p.w * 0.58]) { // the butterflies: three rings and their plates
    const r = Math.min(p.h * 0.3, p.w * 0.24), y = lerp(S.topAt(p.z0, x), top, 0.5), z = p.z0 - 0.045, ring = (q, dz) => { const o = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI * 2; o.push([x + Math.cos(a) * r * q, y + Math.sin(a) * r * q, z + dz]); } return o; };
    W.trim.grid([ring(1.16, -0.02), ring(1.1, 0.008), ring(0.95, 0.006), ring(0.9, -0.03)], false, (k) => [0.3, METAL, METAL * 0.8, 0.1][k]);
    W.trim.grid([[-1, 0], [1, 0]].map(([s]) => [[x + s * r * 0.86, y - r * 0.16, z - 0.004], [x + s * r * 0.86, y + r * 0.16, z - 0.018]]), false, () => 0.5);
  }
}

// ---------------------------------------------------------------- the cabin's inside
// where the dash ends: far enough back that the wheel's rim stands under the glass
function dashAt(S, C) { let z = C.screen - 0.5; for (; z > C.screen - 0.85; z -= 0.02) { const roof = S.cab.roof(z - 0.02)[2]; if (roof(0.5) - S.belt(z) > 0.23) break; } return z; }
// dark shapes, few triangles: a tub, the dash with its hood, a wheel, two seats with headrests, a bench
export function interior(W) {
  const { S, B, trim: T } = W, C = B.cabin, foot = (z) => S.cabRing(z)[0][0] - 0.03, zA = C.screen - 0.05, zB = Math.max(C.deck + 0.08, C.glassEnd - 0.02), by = (z) => S.belt(z);
  const IN = 0.085, IN2 = 0.13, zD = dashAt(S, C), zS = Math.min(C.bpillar + 0.3, C.roofF - 0.32), zP = Math.max(C.bpillar - 0.36, zB + 0.12);
  // the tub: the dash's back down to the floor, along it, up to the bench and the shelf
  const prof = [[zA, by(zA) - 0.015], [zD, by(zD) - 0.1], [zD - 0.02, by(zD) - 0.36], [zP + 0.12, by(zP) - 0.36], [zP, by(zP) - 0.2], [zP - 0.16, by(zP) - 0.03], [zB, by(zB) + 0.012]].map(([z, y]) => [Math.max(z, zB), y]);
  T.grid(prof.map(([z, y]) => [foot(z), 0, -foot(z)].map((x) => [x, y, z])), false, (k) => (k === 0 || k > 4 ? IN : DEEP * 0.6));
  W.both(() => T.grid(prof.map(([z, y]) => [[foot(z), by(z) + 0.004, z], [foot(z), Math.min(y, by(z) + 0.004), z]]), false, () => DEEP * 0.8));
  // the dash: a rounded shelf under the screen, with the hood over the dials
  const dash = [[C.screen - 0.02, 0.012 + S.crownY(C.screen - 0.02) - by(C.screen - 0.02)], [zA - 0.03, 0.03], [zA - 0.12, 0.034], [zD + 0.08, 0.04], [zD + 0.01, 0.02], [zD, -0.03], [zD + 0.05, -0.12]];
  T.grid(dash.map(([z, d]) => [1, 0.55, 0, -0.55, -1].map((q) => [q * foot(z) * 0.99, by(z) + d - (Math.abs(q) === 1 ? 0.012 : 0), z])), false, (k) => [IN, IN, IN, IN2, IN2, DEEP, DEEP][k]);
  const wx = 0.36, hood = (z, h) => { const r = []; for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI; r.push([wx + Math.cos(a) * 0.17, by(z) + 0.025 + Math.sin(a) * h, z]); } return r; };
  T.grid([hood(zD + 0.16, 0.012), hood(zD + 0.05, 0.062), hood(zD + 0.0, 0.066), hood(zD + 0.006, 0.052)], false, (k) => [IN, IN2, IN2, DEEP][k]);
  // the wheel: a thin ring, leaning, its spokes and boss
  const wc = [wx, by(zD) + 0.035, zD - 0.075], ax = unit([0, 0.42, -1]), up = unit(cross(ax, [1, 0, 0])), rw = 0.168, at = (a, r, o) => [wc[0] + Math.cos(a) * r, wc[1] + up[1] * Math.sin(a) * r + ax[1] * o, wc[2] + up[2] * Math.sin(a) * r + ax[2] * o];
  const wr = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI * 2; wr.push([at(a, rw + 0.012, 0.006), at(a, rw - 0.013, 0.006), at(a, rw, -0.014), at(a, rw + 0.012, 0.006)]); }
  T.grid(wr, false, () => IN2);
  for (const a of [0.15, Math.PI - 0.15, -Math.PI / 2]) T.grid([0.03, rw].map((r) => [at(a - 0.02 / r, r, 0.004), at(a + 0.02 / r, r, 0.004)]), false, () => SLAT * 0.7);
  { const r = []; for (let i = 0; i < 8; i++) r.push(at(i / 8 * Math.PI * 2, 0.045, 0.006)); T.fan(at(0, 0, 0.02), r, false, IN2); }
  // the seats: a bucket's back with shoulders, its headrest, the cushion
  const sx = Math.min(0.37, foot(zS) * 0.5), roofY = S.roofTop(zS - 0.2), h = Math.min(0.5, roofY - by(zS) + 0.36 - 0.2);
  W.both(() => {
    const y0 = by(zS) - 0.34, back = (t) => [y0 + t * h, zS - 0.1 - t * 0.2], w = [0.2, 0.225, 0.235, 0.215, 0.14];
    const rows = [0, 0.3, 0.6, 0.84, 1].map((t, k) => { const [y, z] = back(t), q = w[k], d = k === 4 ? 0.03 : 0.055; return [[q, -0.02], [q * 0.92, d], [q * 0.55, d * 0.45], [-q * 0.55, d * 0.45], [-q * 0.92, d], [-q, -0.02], [-q * 0.8, -0.075], [q * 0.8, -0.075], [q, -0.02]].map(([x, dz]) => [sx + x, y, z + dz]); });
    T.grid(rows, false, (k, m) => (m >= 5 && m <= 8 ? IN : IN2)); T.fan([sx, back(1)[0] + 0.012, back(1)[1]], rows[4].slice(0, 8), false, IN2);
    const [yh, zh] = back(1), hr = [0, 0.4, 0.8, 1].map((t) => { const q = [0.07, 0.115, 0.11, 0.06][Math.round(t * 2.5)] ?? 0.1, y = yh + 0.02 + t * 0.115, z = zh - 0.01 - t * 0.03; return [[q, 0], [q * 0.7, 0.04], [-q * 0.7, 0.04], [-q, 0], [-q * 0.7, -0.045], [q * 0.7, -0.045], [q, 0]].map(([x, dz]) => [sx + x, y, z + dz]); });
    T.grid(hr, false, () => IN2); T.fan([sx, yh + 0.14, zh - 0.04], hr[3].slice(0, 6), false, IN2);
    T.box(0.42, 0.1, 0.42, sx, y0 + 0.03, zS + 0.1, { rx: 0.08, col: IN });
  });
  // the bench behind, where the car has room for one
  if (zP - zB > 0.22) { const x = foot(zP) * 0.86, y = by(zP) - 0.05; T.grid([[zP - 0.0, y - 0.16, 1], [zP - 0.05, y + 0.02, 1], [zP - 0.1, y + 0.1, 0.95], [zP - 0.16, y + 0.09, 0.95], [zP - 0.2, y - 0.02, 0.95]].map(([z, yy, q]) => [1, 0.5, 0.06, -0.06, -0.5, -1].map((f) => [f * x * q, yy - (Math.abs(f) === 0.06 ? 0.02 : 0), z])), false, () => IN); }
}
