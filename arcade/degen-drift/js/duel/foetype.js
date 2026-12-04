// DEGEN DRIFT: the foes' lettering (12-01, Kalakar; Evrtek: "The text on the intro cards for the duel characters needs to be
// better"). Every word on a foe's card is drawn here, as filled shapes, by arithmetic: no font, no picture file. One heavy
// alphabet (block letters on the wordmark's rules: straight strokes, 45-degree chamfers), and seven names lettered from it
// or beside it, each its own hand and all one family: thick faces with a bevel, a deep two-tone extrude down and right, a
// dark keyline, a hard shadow, a hot edge in the foe's two colours, every block leaning the same way and the whole card
// climbing to the right at one angle.
//   MAMA TSUNAMI     a swell that rises to the right, foam on the caps, fish scales below the waterline, a breaker behind
//   SIDEWINDER       a western slab that undulates; the S is the snake, fangs in the D, a rattle on the R
//   TIMBER           tall planks, grain and nails, axe chops and a split; the R is coming down
//   GLITCH           square pixels, a cyan and a pink ghost either side, slices knocked sideways, dead pixels
//   HALO             fat stems and hairlines in chrome, a ring of light hooked over the H
//   LAVA LAMP LARRY  bell-bottomed blobs, molten inside, a few bubbles loose
//   THE DEGENERATE   the wordmark's own chamfered letters grown heavy and tall, gold on black, cracked
// Loaded with the first duel (js/duel/slipsui.js asks for it), never at boot; its stylesheet (css/foecards.css) comes with it.
//   intro(F, bits)        the words of a foe's intro: the title slab, the name, the line on its plate, the car
//   outro(how, F, bits)   SLIP TAKEN / SLIP LOST and the foe's line
//   compact(F, cls)       the name on one line, small (the stake table, the course card, the call)
import { VERSION } from '../config.js?v=1.2.8';

let UID = 0;
const R1 = (n) => Math.round(n * 10) / 10;
const pt = (p) => R1(p[0]) + ' ' + R1(p[1]);
const dOf = (polys) => polys.map((p) => 'M' + p.map(pt).join('L') + 'Z').join('');
const line = (pts) => 'M' + pts.map(pt).join('L');
const area = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; };
const turn = (p, pos) => ((area(p) > 0) === pos ? p : p.slice().reverse()); // pos: clockwise on the screen (an outline); a counter runs the other way
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// a random number that is the same every time (the tears, the cracks, the grain)
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const bez = (a, b, c, d, n = 10, skip = false) => { const o = []; for (let i = skip ? 1 : 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]); } return o; };
const ell = (cx, cy, rx, ry, n = 28, a0 = 0, a1 = Math.PI * 2) => { const o = []; for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / (a1 - a0 >= Math.PI * 2 - 0.001 ? n : n - 1); o.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); } return o; };

// ------------------------------------------------------------------------------------------------ the heavy alphabet
// P: W the width of a letter, H its height, v the weight of an upright, h of a bar, c the chamfer, g the gap between letters.
// Each letter: { w, o: outlines, i: counters }. Top left is 0 0, the baseline is H
function alphabet(P) {
  const { W, H, v, h, c } = P, m = H / 2, ci = Math.max(0, c - 0.5 * Math.min(v, h)), dk = v * 1.08, pd = v * 0.95;
  const bx = (x0, y0, x1, y1, tl = 0, tr = 0, br = 0, bl = 0) => { const p = []; if (tl) p.push([x0, y0 + tl], [x0 + tl, y0]); else p.push([x0, y0]); if (tr) p.push([x1 - tr, y0], [x1, y0 + tr]); else p.push([x1, y0]); if (br) p.push([x1, y1 - br], [x1 - br, y1]); else p.push([x1, y1]); if (bl) p.push([x0 + bl, y1], [x0, y1 - bl]); else p.push([x0, y1]); return p; };
  const cb = Math.min(ci, Math.max(0, (m - 1.5 * h) / 2)), ta = Math.max(h + ci + 2, H * 0.34);
  const dot = (x = 0) => bx(x, H - pd, x + pd, H);
  return {
    A: () => { const ca = Math.max(c, W * 0.3), yb = H * 0.6, cj = Math.max(0, ca - 0.36 * (v + h)); return { w: W, o: [[[0, H], [0, ca], [ca, 0], [W - ca, 0], [W, ca], [W, H], [W - v, H], [W - v, yb + h], [v, yb + h], [v, H]]], i: [cj ? [[v, h + cj], [v + cj, h], [W - v - cj, h], [W - v, h + cj], [W - v, yb], [v, yb]] : bx(v, h, W - v, yb)] }; },
    B: () => { const n = W * 0.08; return { w: W, o: [[[0, 0], [W - c, 0], [W, c], [W, m - n], [W - n, m], [W, m + n], [W, H - c], [W - c, H], [0, H]]], i: [bx(v, h, W - v, m - h / 2, 0, cb, cb, 0), bx(v, m + h / 2, W - v, H - h, 0, cb, cb, 0)] }; },
    C: () => ({ w: W * 0.96, o: [((X) => [[X, ta], [X, c], [X - c, 0], [c, 0], [0, c], [0, H - c], [c, H], [X - c, H], [X, H - c], [X, H - ta], [X - v, H - ta], [X - v, H - h - ci], [X - v - ci, H - h], [v + ci, H - h], [v, H - h - ci], [v, h + ci], [v + ci, h], [X - v - ci, h], [X - v, h + ci], [X - v, ta]])(W * 0.96)], i: [] }),
    D: () => { const cD = c * 1.5, c2 = Math.max(0, cD - 0.5 * Math.min(v, h)); return { w: W, o: [bx(0, 0, W, H, 0, cD, cD, 0)], i: [bx(v, h, W - v, H - h, 0, c2, c2, 0)] }; },
    E: () => { const We = W * 0.9, Wm = W * 0.76; return { w: We, o: [[[0, 0], [We, 0], [We, h], [v, h], [v, m - h / 2], [Wm, m - h / 2], [Wm, m + h / 2], [v, m + h / 2], [v, H - h], [We, H - h], [We, H], [0, H]]], i: [] }; },
    F: () => { const We = W * 0.88, Wm = W * 0.72; return { w: We, o: [[[0, 0], [We, 0], [We, h], [v, h], [v, m - h / 2], [Wm, m - h / 2], [Wm, m + h / 2], [v, m + h / 2], [v, H], [0, H]]], i: [] }; },
    G: () => { const mg = H * 0.5, Wg = W * 0.5; return { w: W, o: [[[W, ta], [W, c], [W - c, 0], [c, 0], [0, c], [0, H - c], [c, H], [W - c, H], [W, H - c], [W, mg], [Wg, mg], [Wg, mg + h], [W - v, mg + h], [W - v, H - h - ci], [W - v - ci, H - h], [v + ci, H - h], [v, H - h - ci], [v, h + ci], [v + ci, h], [W - v - ci, h], [W - v, h + ci], [W - v, ta]]], i: [] }; },
    H: () => ({ w: W, o: [[[0, 0], [v, 0], [v, m - h / 2], [W - v, m - h / 2], [W - v, 0], [W, 0], [W, H], [W - v, H], [W - v, m + h / 2], [v, m + h / 2], [v, H], [0, H]]], i: [] }),
    I: () => ({ w: v, o: [bx(0, 0, v, H)], i: [] }),
    J: () => { const X = W * 0.9, tj = H * 0.34; return { w: X, o: [[[X - v, 0], [X, 0], [X, H - c], [X - c, H], [c, H], [0, H - c], [0, H - tj], [v, H - tj], [v, H - h - ci], [v + ci, H - h], [X - v - ci, H - h], [X - v, H - h - ci]]], i: [] }; },
    K: () => { const X = W * 1.04, a = H * 0.14, xg = Math.max(v + 3, X - (X - dk - v) * m / (m - a)); return { w: X, o: [[[0, 0], [v, 0], [v, m - a], [X - dk, 0], [X, 0], [xg, m], [X, H], [X - dk, H], [v, m + a], [v, H], [0, H]]], i: [] }; },
    L: () => { const X = W * 0.86; return { w: X, o: [[[0, 0], [v, 0], [v, H - h], [X, H - h], [X, H], [0, H]]], i: [] }; },
    M: () => { const X = W * 1.36, vy = H * 0.5, dd = H * 0.36; return { w: X, o: [[[0, 0], [v, 0], [X / 2, vy], [X - v, 0], [X, 0], [X, H], [X - v, H], [X - v, dd], [X / 2, vy + dd], [v, dd], [v, H], [0, H]]], i: [] }; },
    N: () => { const X = W * 1.04, dn = H * 0.42; return { w: X, o: [[[0, 0], [v, 0], [X - v, H - dn], [X - v, 0], [X, 0], [X, H], [X - v, H], [v, dn], [v, H], [0, H]]], i: [] }; },
    O: () => ({ w: W, o: [bx(0, 0, W, H, c, c, c, c)], i: [bx(v, h, W - v, H - h, ci, ci, ci, ci)] }),
    P: () => { const pm = H * 0.62; return { w: W, o: [[[0, 0], [W - c, 0], [W, c], [W, pm - c], [W - c, pm], [v, pm], [v, H], [0, H]]], i: [bx(v, h, W - v, pm - h, 0, cb, cb, 0)] }; },
    Q: () => ({ w: W, o: [bx(0, 0, W, H, c, c, c, c), [[W * 0.46, H * 0.7], [W * 0.46 + dk, H * 0.7], [W * 1.1, H * 1.1], [W * 1.1 - dk, H * 1.1]]], i: [bx(v, h, W - v, H - h, ci, ci, ci, ci)] }),
    R: () => { const pm = H * 0.56, X = W * 1.04, xk = W - Math.max(c, W * 0.24), xl = xk - dk, o = [[0, 0], [W - c, 0], [W, c], [W, pm - c], [W - c, pm], [xk, pm], [X, H], [X - dk, H]]; if (xl >= v + 1) o.push([xl, pm], [v, pm]); else o.push([v, pm + (v - xl) * (H - pm) / (X - dk - xl)]); o.push([v, H], [0, H]); return { w: X, o: [o], i: [bx(v, h, W - v, pm - h, 0, cb, cb, 0)] }; },
    S: () => { const ts = H * 0.32; return { w: W, o: [[[c, 0], [W - c, 0], [W, c], [W, ts], [W - v, ts], [W - v, h], [v, h], [v, m - h / 2], [W - c, m - h / 2], [W, m - h / 2 + c], [W, H - c], [W - c, H], [c, H], [0, H - c], [0, H - ts], [v, H - ts], [v, H - h], [W - v, H - h], [W - v, m + h / 2], [c, m + h / 2], [0, m + h / 2 - c], [0, c]]], i: [] }; },
    T: () => ({ w: W, o: [[[0, 0], [W, 0], [W, h], [(W + v) / 2, h], [(W + v) / 2, H], [(W - v) / 2, H], [(W - v) / 2, h], [0, h]]], i: [] }),
    U: () => ({ w: W, o: [[[0, 0], [v, 0], [v, H - h - ci], [v + ci, H - h], [W - v - ci, H - h], [W - v, H - h - ci], [W - v, 0], [W, 0], [W, H - c], [W - c, H], [c, H], [0, H - c]]], i: [] }),
    V: () => { const X = W * 1.08, dv = v * 1.02, f = v * 0.4, yi = (X / 2 - dv) * H / (X / 2 - f); return { w: X, o: [[[0, 0], [dv, 0], [X / 2, yi], [X - dv, 0], [X, 0], [X / 2 + f, H], [X / 2 - f, H]]], i: [] }; },
    W: () => { const X = W * 1.66, dv = v * 0.84, f = v * 0.34, g = v * 0.3, b1 = X * 0.285, b2 = X - b1, ym = H * 0.2, yi = (b1 - dv) * H / (b1 - f), yo = H + (X / 2 - b1 - f) * (ym - yi) / (X / 2 - g - b1); return { w: X, o: [[[0, 0], [dv, 0], [b1, yi], [X / 2 - g, ym], [X / 2 + g, ym], [b2, yi], [X - dv, 0], [X, 0], [b2 + f, H], [b2 - f, H], [X / 2, yo], [b1 + f, H], [b1 - f, H]]], i: [] }; },
    X: () => { const X = W * 1.06, dx = v * 1.12, t = (X - 2 * dx) / (2 * (X - dx)); return { w: X, o: [[[0, 0], [dx, 0], [X / 2, t * H], [X - dx, 0], [X, 0], [(X + dx) / 2, m], [X, H], [X - dx, H], [X / 2, H - t * H], [dx, H], [0, H], [(X - dx) / 2, m]]], i: [] }; },
    Y: () => { const X = W * 1.08, dv = v * 1.02, yb = H * 0.52, ya = (X / 2 - dv) * yb / ((X - v) / 2); return { w: X, o: [[[0, 0], [dv, 0], [X / 2, ya], [X - dv, 0], [X, 0], [(X + v) / 2, yb], [(X + v) / 2, H], [(X - v) / 2, H], [(X - v) / 2, yb]]], i: [] }; },
    Z: () => { const dz = v * 1.25; return { w: W, o: [[[0, 0], [W, 0], [W, h], [dz, H - h], [W, H - h], [W, H], [0, H], [0, H - h], [W - dz, h], [0, h]]], i: [] }; },
    7: () => { const X = W * 0.92; return { w: X, o: [[[0, 0], [X, 0], [X, h], [X * 0.3 + dk, H], [X * 0.3, H], [X - dk, h], [0, h]]], i: [] }; },
    '.': () => ({ w: pd, o: [dot()], i: [] }),
    ',': () => ({ w: pd, o: [[[0, H - pd], [pd, H - pd], [pd, H], [pd * 0.4, H + pd * 0.8], [0, H + pd * 0.8], [pd * 0.3, H], [0, H]]], i: [] }),
    "'": () => ({ w: pd, o: [[[0, 0], [pd, 0], [pd * 0.75, pd * 1.5], [pd * 0.15, pd * 1.5]]], i: [] }),
    '!': () => ({ w: v, o: [[[0, 0], [v, 0], [v * 0.84, H - pd - H * 0.1], [v * 0.16, H - pd - H * 0.1]], bx((v - pd) / 2, H - pd, (v + pd) / 2, H)], i: [] }),
    '?': () => { const X = W * 0.88, cx = X * 0.56, q = H - pd - H * 0.09, ts = H * 0.34; return { w: X, o: [[[c, 0], [X - c, 0], [X, c], [X, m - c], [X - c, m + h * 0.1], [cx + v / 2, m + h * 0.1], [cx + v / 2, q], [cx - v / 2, q], [cx - v / 2, m - h * 0.9], [X - v, m - h * 0.9], [X - v, h], [v, h], [v, ts], [0, ts], [0, c]], bx(cx - pd / 2, H - pd, cx + pd / 2, H)], i: [] }; },
    '-': () => ({ w: W * 0.56, o: [bx(0, m - h * 0.45, W * 0.56, m + h * 0.45)], i: [] }),
    ' ': () => ({ w: W * 0.42, o: [], i: [] }),
  };
}
const KERN = { LT: -0.14, LY: -0.14, LV: -0.12, TA: -0.08, AT: -0.08, AV: -0.06, VA: -0.06, AY: -0.06, YA: -0.06, FA: -0.08, 'T.': -0.1, 'Y.': -0.12, 'T,': -0.1, 'Y,': -0.12, "'S": -0.06, "'R": -0.04, "'T": 0, "'V": -0.04, "'L": -0.04, "'7": -0.04, 'R.': 0.02 };
// a word set: { gl: [{ ch, x, w, o, i }], w }
function setWord(str, P, AB = alphabet(P)) {
  let x = 0; const gl = []; let prev = '';
  for (const ch of String(str).toUpperCase()) {
    const f = AB[ch]; if (!f) { prev = ''; continue; }
    const g = f(); x += (KERN[prev + ch] || 0) * P.W;
    gl.push({ ch, x, w: g.w, o: g.o.map((p) => p.map((q) => [q[0] + x, q[1]])), i: g.i.map((p) => p.map((q) => [q[0] + x, q[1]])) });
    x += g.w + (ch === ' ' ? 0 : P.g); prev = ch;
  }
  return { gl, w: Math.max(0, x - P.g), H: P.H };
}
// every outline of a set as one list of polygons, wound right (outlines one way, counters the other), through a map of points
const flat = (gl, f = null) => { const out = []; for (const g of gl) { for (const p of g.o) out.push(turn(f ? p.map((q) => f(q[0], q[1], g)) : p, true)); for (const p of g.i) out.push(turn(f ? p.map((q) => f(q[0], q[1], g)) : p, false)); } return out; };
// more points along a polygon's sides, so a bend bends them
const cut = (p, max) => { const o = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / max)); for (let k = 0; k < n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return o; };
const cutGl = (gl, max) => gl.map((g) => Object.assign({}, g, { o: g.o.map((p) => cut(p, max)), i: g.i.map((p) => cut(p, max)) }));
// its corners rounded (r), each by n points
const round = (p, r, n = 3) => { if (!r) return p; const o = [], N = p.length; for (let i = 0; i < N; i++) { const a = p[(i + N - 1) % N], b = p[i], c = p[(i + 1) % N], la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]); if (la < 0.01 || lc < 0.01) continue; const ra = Math.min(r, la / 2), rc = Math.min(r, lc / 2), p0 = [b[0] + (a[0] - b[0]) * ra / la, b[1] + (a[1] - b[1]) * ra / la], p1 = [b[0] + (c[0] - b[0]) * rc / lc, b[1] + (c[1] - b[1]) * rc / lc]; for (let k = 0; k <= n; k++) { const t = k / n, u = 1 - t; o.push([u * u * p0[0] + 2 * u * t * b[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * b[1] + t * t * p1[1]]); } } return o; };
const roundGl = (gl, r, n = 3) => gl.map((g) => Object.assign({}, g, { o: g.o.map((p) => round(p, r, n)), i: g.i.map((p) => round(p, r * 0.7, n)) }));
const boxOf = (polys, pad = 0) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of polys) for (const q of p) { if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0]; if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1]; } return [x0 - pad, y0 - pad, x1 + pad, y1 + pad]; };
const grow = (b, c) => (b ? [Math.min(b[0], c[0]), Math.min(b[1], c[1]), Math.max(b[2], c[2]), Math.max(b[3], c[3])] : c.slice());

// ------------------------------------------------------------------------------------------------ a solid: the layers
// polys: wound polygons. S: face (a paint, or (id, box) => [defs, paint]), key (the keyline), kw its weight, ex [dx, dy] the
// extrude, exA the walls that face down, exB the walls that face right, exD the dark behind, edge the hot edge, ew its
// weight, sh [dx, dy] the hard shadow, bev the bevel's width, hi lo its light and dark, inner(id, box) what is drawn on the
// face, back(id, box) behind it all, over(id, box) on top. Returns the markup and its box
function solid(polys, S) {
  const id = 'ft' + (++UID), [ex, ey] = S.ex || [0, 0], face = dOf(polys), fb = boxOf(polys);
  let all = '', A = '', B = '', hi = '', lo = '';
  for (const p of polys) for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy); if (len < 0.05) continue;
    const nx = dy / len, ny = -dx / len; // outward
    if (ex || ey) {
      const q = turn([a, b, [b[0] + ex, b[1] + ey], [a[0] + ex, a[1] + ey]], true), d = 'M' + q.map(pt).join('L') + 'Z'; all += d;
      if (nx * ex + ny * ey > 0.01) { if (ny > Math.abs(nx) * 0.8) A += d; else B += d; }
    }
    if (S.bev) { const l = nx * -0.55 + ny * -0.83, s = 'M' + pt(a) + 'L' + pt(b); if (l > 0.3) hi += s; else if (l < -0.3) lo += s; }
  }
  if (ex || ey) all += dOf(polys.map((p) => p.map((q) => [q[0] + ex, q[1] + ey])));
  const kw = S.kw || 0, ew = S.ew || 0, sh = S.sh || [0, 0];
  let defs = `<path id="${id}f" d="${face}"/><clipPath id="${id}c"><use href="#${id}f"/></clipPath>`, paint = S.face;
  if (typeof paint === 'function') { const r = paint(id, fb); defs += r[0]; paint = r[1]; }
  const body = `<use href="#${id}f"/>${all ? `<path d="${all}"/>` : ''}`;
  const s = `<defs>${defs}</defs>${S.back ? S.back(id, fb) : ''}
${sh[0] || sh[1] ? `<g transform="translate(${sh[0]} ${sh[1]})" fill="${S.shc || '#06020e'}" stroke="${S.shc || '#06020e'}" stroke-width="${kw + ew}" stroke-linejoin="round" opacity="${S.sho || 0.7}">${body}</g>` : ''}
${ew ? `<g fill="${S.edge}" stroke="${S.edge}" stroke-width="${kw + ew * 2}" stroke-linejoin="round">${body}</g>` : ''}
${all ? `<path d="${all}" fill="${S.exD || '#0a0414'}" stroke="${S.exD || '#0a0414'}" stroke-width="${kw}" stroke-linejoin="round"/><path d="${A}" fill="${S.exA}"/><path d="${B}" fill="${S.exB}"/>` : ''}
${kw ? `<use href="#${id}f" fill="${S.key}" stroke="${S.key}" stroke-width="${kw}" stroke-linejoin="round"/>` : ''}
${S.under ? S.under(id, fb) : ''}<use href="#${id}f" fill="${paint}"/>
<g clip-path="url(#${id}c)">${S.inner ? S.inner(id, fb) : ''}${S.bev ? `<path d="${lo}" fill="none" stroke="${S.lo || '#1a0620'}" stroke-opacity="${S.loO || 0.4}" stroke-width="${S.bev * 2}" stroke-linecap="round"/><path d="${hi}" fill="none" stroke="${S.hi || '#fff'}" stroke-opacity="${S.hiO || 0.75}" stroke-width="${S.bev * 2}" stroke-linecap="round"/>` : ''}</g>${S.over ? S.over(id, fb) : ''}`;
  const pad = kw / 2 + ew + 2;
  return { s, box: [fb[0] - pad, fb[1] - pad, fb[2] + pad + Math.max(0, ex) + Math.max(0, sh[0]), fb[3] + pad + Math.max(0, ey) + Math.max(0, sh[1])] };
}
// a vertical gradient over the face's own height: stops [[offset, colour], ...]
const vgrad = (stops) => (id, b) => [`<linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="0" y1="${R1(b[1])}" x2="0" y2="${R1(b[3])}">${stops.map((s) => `<stop offset="${s[0]}" stop-color="${s[1]}"/>`).join('')}</linearGradient>`, `url(#${id}g)`];
// a four-point glint
const glint = (x, y, r, col = '#fff') => `<path d="M${R1(x)} ${R1(y - r)}L${R1(x + r * 0.16)} ${R1(y - r * 0.16)}L${R1(x + r)} ${R1(y)}L${R1(x + r * 0.16)} ${R1(y + r * 0.16)}L${R1(x)} ${R1(y + r)}L${R1(x - r * 0.16)} ${R1(y + r * 0.16)}L${R1(x - r)} ${R1(y)}L${R1(x - r * 0.16)} ${R1(y - r * 0.16)}Z" fill="${col}"/>`;

// the lean every block shares (the climb to the right is the stage's: one angle for the whole stack)
const TILT = (skew = -9, rot = 0) => { const k = Math.tan(skew * Math.PI / 180), a = rot * Math.PI / 180, co = Math.cos(a), si = Math.sin(a); return (x, y) => { const X = x + k * (y - 50); return [X * co - y * si, X * si + y * co]; }; };
// groups of markup, each with its box, as layers of one picture: [{ s, box }] -> { layers: [svg...], w, h, org: [[x%, y%]...] }
function picture(groups, cls, label, pad = 4) {
  let b = null; for (const g of groups) b = grow(b, g.box);
  const x = Math.floor(b[0] - pad), y = Math.floor(b[1] - pad), w = Math.ceil(b[2] + pad) - x, h = Math.ceil(b[3] + pad) - y;
  return { w, h, x, y, n: groups.length, cls, label, parts: groups.map((g) => ({ s: g.s, ox: R1(100 * ((g.box[0] + g.box[2]) / 2 - x) / w), oy: R1(100 * ((g.box[1] + g.box[3]) / 2 - y) / h), cls: g.cls || '', style: g.style || '' })) };
}
// one picture's layers as markup: a box with the picture's shape, a layer for each group that lands on its own
const layersHtml = (pic, cls = '', style = '') => `<div class="fcpic ${pic.cls} ${cls}" style="aspect-ratio:${pic.w}/${pic.h};${style}" role="img" aria-label="${esc(pic.label)}"${pic.cap ? ` data-cap="${pic.cap.toFixed(4)}"` : ''}>${pic.parts.map((p, k) => `<svg class="fcl fcl${k + 1} ${p.cls}" viewBox="${pic.x} ${pic.y} ${pic.w} ${pic.h}" style="--ox:${p.ox}%;--oy:${p.oy}%;${p.style}" aria-hidden="true">${p.s}</svg>`).join('')}</div>`;
const oneSvg = (pic, cls = '') => `<svg class="${cls}" viewBox="${pic.x} ${pic.y} ${pic.w} ${pic.h}" style="aspect-ratio:${pic.w}/${pic.h}" role="img" aria-label="${esc(pic.label)}">${pic.parts.map((p) => `<g class="${p.cls}">${p.s}</g>`).join('')}</svg>`;

const BASE = { W: 62, H: 100, v: 23, h: 20, c: 12, g: 7 };
const DARK = '#12061f';

// ------------------------------------------------------------------------------------------------ the seven names
// each: (small) => picture. small: the name on one line, flat enough to read at a thumb's height
const NAMES = {
  // a swell: the letters grow to the right and lean into it, foam on their caps, scales below, a breaker curling over the end
  'mama-tsunami': (F, small) => {
    const P = { W: 62, H: 100, v: 24, h: 21, c: 13, g: 6 }, T = TILT(-10, 0), rows = small ? [['MAMA TSUNAMI', 1, 0, 0]] : [['MAMA', 0.7, 8, 0], ['TSUNAMI', 1, 0, 80]];
    const S0 = { key: '#04222a', kw: small ? 5 : 7, ex: small ? [4, 5] : [13, 17], exA: '#8a2c0c', exB: '#d9541c', exD: '#3a1206', edge: '#eafffb', ew: small ? 0 : 2.2, sh: small ? [0, 0] : [9, 11], bev: small ? 0 : 2.6, hiO: 0.85,
      face: vgrad([[0, '#ffffff'], [0.2, '#c8fff6'], [0.5, '#2ee6d0'], [1, '#0a7a80']]) };
    const groups = rows.map(([str, sc, ox, oy], ri) => {
      const word = setWord(str, P), w = word.w;
      const bend = (x, y) => { const u = x / w, k = small ? 1 : 0.86 + 0.26 * u, yy = P.H - (P.H - y) * k + (small ? 0 : 3 * Math.sin(u * 7)); return [x + (small ? 0 : 13 * ((P.H - yy) / P.H) ** 2 * k), yy]; };
      const map = (x, y) => { const q = bend(x, y); return T(ox + q[0] * sc, oy + q[1] * sc); };
      const polys = flat(roundGl(cutGl(word.gl, 14), 6), map);
      // foam: a white cap on every letter, its lower edge in scallops, a drip here and there
      const foam = []; for (let x = -6; x <= w + 6; x += 6) foam.push(map(x, 15 + 7 * Math.abs(Math.sin(x * 0.115 + ri)) + (Math.sin(x * 0.047 + ri * 2) > 0.93 ? 13 : 0))); foam.push(map(w + 6, -30), map(-6, -30));
      // scales: rows of little arcs under the waterline
      let scales = ''; if (!small) for (let r = 0; r < 4; r++) for (let x = -8 + (r % 2) * 7; x < w; x += 14) { const y = 60 + r * 11; scales += 'M' + pt(map(x, y)) + 'Q' + pt(map(x + 7, y + 9)) + ' ' + pt(map(x + 14, y)); }
      const g = solid(polys, Object.assign({}, S0, {
        inner: () => `<path d="${line(foam)}Z" fill="#ffffff" opacity="0.96"/>${scales ? `<path d="${scales}" fill="none" stroke="#06606a" stroke-width="2.4" opacity="0.55"/>` : ''}`,
        back: small || ri === 0 ? null : () => {
          // the breaker: rising behind the last letters, curling back over them
          const P2 = (q) => T(ox + q[0] * sc, oy + q[1] * sc);
          const crest = [...bez([w * 0.36, 30], [w * 0.6, -6], [w * 0.8, -60], [w + 8, -74], 14), ...bez([w + 8, -74], [w + 46, -84], [w + 78, -50], [w + 70, -6], 10, true)]; // its back, up and over
          const hollow = [...bez([w + 70, -6], [w + 62, -30], [w + 44, -44], [w + 24, -36], 8, true), ...bez([w + 24, -36], [w + 40, -8], [w + 46, 50], [w + 30, 104], 10, true)]; // the lip, and the face under it
          const c = [...crest, ...hollow, [w * 0.36, 104]].map(P2), foamLine = crest.map(P2);
          const fingers = [[w + 70, -6, 9], [w + 60, 8, 6], [w + 76, 12, 5], [w + 66, 26, 4]].map(([x, y, r]) => { const q = P2([x, y]); return `<circle cx="${R1(q[0])}" cy="${R1(q[1])}" r="${R1(r * sc)}" fill="#fff" stroke="#04222a" stroke-width="2"/>`; }).join('');
          const spray = [[w * 0.62, -40, 5], [w * 0.7, -62, 3.5], [w * 0.5, -22, 3], [w + 30, -98, 4.5], [w + 62, -92, 3], [w - 30, -96, 3], [w + 96, -40, 3.5]].map(([x, y, r]) => { const q = P2([x, y]); return `<circle cx="${R1(q[0])}" cy="${R1(q[1])}" r="${r}" fill="#eafffb"/>`; }).join('');
          return `<path d="${line(c)}Z" fill="#ff7a3c" stroke="#3a1206" stroke-width="5" stroke-linejoin="round" transform="translate(10 12)"/><path d="${line(c)}Z" fill="#0d9a94" stroke="#04222a" stroke-width="6" stroke-linejoin="round"/><path d="${line(foamLine)}" fill="none" stroke="#04222a" stroke-width="19" stroke-linecap="round" stroke-linejoin="round"/><path d="${line(foamLine)}" fill="none" stroke="#ffffff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>${fingers}${spray}`;
        },
        over: small ? null : () => [[0.2, 118, 5], [0.5, 126, 4], [0.52, 138, 2.5], [0.83, 121, 4]].map(([u, y, r]) => { const q = map(u * w, y); return `<path d="M${R1(q[0])} ${R1(q[1] - r * 2.2)}Q${R1(q[0] + r * 1.5)} ${R1(q[1] + r)} ${R1(q[0])} ${R1(q[1] + r)}Q${R1(q[0] - r * 1.5)} ${R1(q[1] + r)} ${R1(q[0])} ${R1(q[1] - r * 2.2)}Z" fill="#7ff3e6" stroke="#04222a" stroke-width="2"/>`; }).join(''),
      }));
      if (ri === 1 && !small) g.box = grow(g.box, boxOf([[T(ox + (w - 100) * sc, oy - 104 * sc), T(ox + (w + 104) * sc, oy + 130 * sc)]]));
      return g;
    });
    return picture(groups, 'n-mama', F.who);
  },
  // a western slab that winds. The S is the snake itself; fangs hang in the D; the R ends in a rattle
  sidewinder: (F, small) => {
    const H = 100, v = 22, sh = 23, s = 9, T = TILT(-7, 0), amber = vgrad([[0, '#fff6cc'], [0.45, '#ffb347'], [1, '#e0701a']]);
    // the slab letters: uprights (v) under fat slabs (sh) that overhang (s)
    const SL = {
      I: () => ({ w: v + 2 * s, o: [[[0, 0], [v + 2 * s, 0], [v + 2 * s, sh], [v + s, sh], [v + s, H - sh], [v + 2 * s, H - sh], [v + 2 * s, H], [0, H], [0, H - sh], [s, H - sh], [s, sh], [0, sh]]], i: [] }),
      D: () => { const W = 68, c = 20; return { w: W, o: [[[0, 0], [W - c, 0], [W, c], [W, H - c], [W - c, H], [0, H], [0, H - sh], [s, H - sh], [s, sh], [0, sh]]], i: [[[s + v, sh], [W - v - 8, sh], [W - v, sh + 8], [W - v, H - sh - 8], [W - v - 8, H - sh], [s + v, H - sh]]] }; },
      E: () => { const W = 62, ta = 38, vt = 13, Wm = 46, hm = 15, m = H / 2; return { w: W, o: [[[0, 0], [W, 0], [W, ta], [W - vt, ta], [W - vt, sh], [s + v, sh], [s + v, m - hm / 2], [Wm, m - hm / 2], [Wm, m + hm / 2], [s + v, m + hm / 2], [s + v, H - sh], [W - vt, H - sh], [W - vt, H - ta], [W, H - ta], [W, H], [0, H], [0, H - sh], [s, H - sh], [s, sh], [0, sh]]], i: [] }; },
      N: () => { const R = 70, dn = 44; return { w: R + s, o: [[[0, 0], [s + v, 0], [R - v, H - dn], [R - v, sh], [R - v - s, sh], [R - v - s, 0], [R + s, 0], [R + s, sh], [R, sh], [R, H], [R - v, H], [s + v, dn], [s + v, H - sh], [2 * s + v, H - sh], [2 * s + v, H], [0, H], [0, H - sh], [s, H - sh], [s, sh], [0, sh]]], i: [] }; },
      W: () => { const X = 108, dv = 20, f = 8, g = 7, b1 = 31, b2 = X - b1, ym = 20, yi = (b1 - dv) * H / (b1 - f), yo = H + (X / 2 - b1 - f) * (ym - yi) / (X / 2 - g - b1), xi = dv + (b1 - dv) * sh / yi, xo = (b1 - f) * sh / H; return { w: X + 2 * s, o: [[[-s, 0], [dv + s, 0], [dv + s, sh], [xi, sh], [b1, yi], [X / 2 - g, ym], [X / 2 + g, ym], [b2, yi], [X - xi, sh], [X - dv - s, sh], [X - dv - s, 0], [X + s, 0], [X + s, sh], [X - xo, sh], [b2 + f, H], [b2 - f, H], [X / 2, yo], [b1 + f, H], [b1 - f, H], [xo, sh], [-s, sh]].map((q) => [q[0] + s, q[1]])], i: [] }; },
      R: () => { const W = 66, c = 16, pm = 58, dk = 25, X = W + 4; return { w: X + s, o: [[[0, 0], [W - c, 0], [W, c], [W, pm - c], [W - c, pm], [X, H - sh], [X + s, H - sh], [X + s, H], [X - dk, H], [s + v, pm + 7], [s + v, H - sh], [2 * s + v, H - sh], [2 * s + v, H], [0, H], [0, H - sh], [s, H - sh], [s, sh], [0, sh]]], i: [[[s + v, sh], [W - v - 6, sh], [W - v, sh + 6], [W - v, pm - sh + 4 - 6], [W - v - 6, pm - sh + 4], [s + v, pm - sh + 4]]] }; },
      ' ': () => ({ w: 26, o: [], i: [] }),
    };
    // the snake: a body drawn along an S, fat in the middle, a wedge of a head at the top, thin at the tail
    const snake = (k = 1) => {
      const cl = [...bez([70, 20], [58, -8], [4, -8], [10, 30], 14), ...bez([10, 30], [14, 52], [58, 48], [60, 72], 14, true), ...bez([60, 72], [62, 100], [20, 108], [2, 84], 14, true)], N = cl.length, L = [], Rr = [];
      for (let i = 0; i < N; i++) { const a = cl[Math.max(0, i - 1)], b = cl[Math.min(N - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, t = i / (N - 1), wd = (t < 0.06 ? 8 + t * 220 : t < 0.13 ? 21.2 - (t - 0.06) * 100 : 14.2 - Math.max(0, t - 0.55) * 17) * (t < 0.13 ? 1 : 0.92); L.push([cl[i][0] + dy / l * wd, cl[i][1] - dx / l * wd]); Rr.push([cl[i][0] - dy / l * wd, cl[i][1] + dx / l * wd]); }
      const snout = [cl[0][0] + 9, cl[0][1] + 13];
      return { w: 76 * k, cl, o: [[snout, ...L, ...Rr.reverse()].map((q) => [q[0] * k, q[1] * k])], i: [] };
    };
    const SK = snake();
    const AB = Object.assign({}, SL, { S: () => ({ w: SK.w, o: SK.o, i: [] }) });
    const rows = small ? [['SIDEWINDER', 1, 0, 0]] : [['SIDE', 1.24, 0, 0], ['WINDER', 1, 26, 136]];
    const S0 = { key: '#2a0818', kw: small ? 5 : 7, ex: small ? [4, 5] : [13, 17], exA: '#5c1238', exB: '#a02a66', exD: '#2a0818', edge: '#ffe9b0', ew: small ? 0 : 2.2, sh: small ? [0, 0] : [9, 11], bev: small ? 0 : 2.6, face: amber };
    const groups = rows.map(([str, sc, ox, oy], ri) => {
      const word = setWord(str, { W: 62, H, g: 8 }, AB), w = word.w;
      const map = (x, y) => T(ox + x * sc, oy + (y + (small ? 0 : 6 * Math.sin(x * 0.021 + ri * 2.4))) * sc);
      const polys = flat(cutGl(word.gl, 16), map);
      const sg = word.gl.find((g) => g.ch === 'S'), dg = word.gl.find((g) => g.ch === 'D'), rg = word.gl[word.gl.length - 1];
      let diamonds = ''; if (!small) for (let x = 6; x < w; x += 23) diamonds += 'M' + [[x, 50], [x + 8, 41], [x + 16, 50], [x + 8, 59]].map((q) => pt(map(q[0], q[1]))).join('L') + 'Z';
      let extra = '', under = '';
      if (sg) { // the snake's back, its eye, its tongue
        const cl = SK.cl.map((q) => map(q[0] + sg.x, q[1])), eye = map(sg.x + 64, 9), t0 = map(sg.x + 79, 33), t1 = map(sg.x + 92, 46), t2 = map(sg.x + 100, 43), t3 = map(sg.x + 97, 56);
        let back = ''; for (let i = 5; i < cl.length - 4; i += 3) { const a = cl[i - 1], b = cl[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, r = 5.4 * sc; back += 'M' + pt([cl[i][0] - dx / l * r, cl[i][1] - dy / l * r]) + 'L' + pt([cl[i][0] + dy / l * r, cl[i][1] - dx / l * r]) + 'L' + pt([cl[i][0] + dx / l * r, cl[i][1] + dy / l * r]) + 'L' + pt([cl[i][0] - dy / l * r, cl[i][1] + dx / l * r]) + 'Z'; }
        extra += `<path d="${back}" fill="#c03c7c" opacity="0.85"/><circle cx="${R1(eye[0])}" cy="${R1(eye[1])}" r="${R1(3.6 * sc)}" fill="#2a0818"/><circle cx="${R1(eye[0] - sc)}" cy="${R1(eye[1] - sc)}" r="${R1(1.2 * sc)}" fill="#fff"/>`;
        if (!small) under += `<path d="M${pt(t0)}L${pt(t1)}L${pt(t2)}M${pt(t1)}L${pt(t3)}" fill="none" stroke="#ff3f7a" stroke-width="${R1(3.4 * sc)}" stroke-linecap="round" stroke-linejoin="round"/>`;
      }
      const overs = [];
      if (dg && !small && ri === 0) { // the fangs, and one drop
        const fang = (x) => 'M' + [[x - 5.5, sh - 1], [x + 5.5, sh - 1], [x + 1.5, sh + 27]].map((q) => pt(map(dg.x + q[0], q[1]))).join('L') + 'Z', dr = map(dg.x + 45, sh + 38);
        overs.push(`<path d="${fang(37)}${fang(52)}" fill="#fffdf4" stroke="#2a0818" stroke-width="2.4" stroke-linejoin="round"/><path d="M${R1(dr[0])} ${R1(dr[1] - 8)}Q${R1(dr[0] + 6)} ${R1(dr[1] + 4)} ${R1(dr[0])} ${R1(dr[1] + 4)}Q${R1(dr[0] - 6)} ${R1(dr[1] + 4)} ${R1(dr[0])} ${R1(dr[1] - 8)}Z" fill="#d6ff6a" stroke="#2a0818" stroke-width="1.6"/>`);
      }
      const g = solid(polys, Object.assign({}, S0, { inner: () => `${diamonds ? `<path d="${diamonds}" fill="#c0541a" opacity="0.5"/>` : ''}${extra}`, under: () => under, over: () => overs.join('') }));
      if (rg.ch === 'R' && !small && ri === 1) { // the rattle: beads off the foot of the R
        const beads = [[0, 0, 12], [15, 5, 10.5], [28, 8, 9], [39, 9, 7.5], [48, 8, 6]].map(([dx, dy, r]) => turn(ell(rg.x + rg.w + 6 + dx, H - 11 + dy, r * 0.74, r, 12).map((q) => map(q[0], q[1])), true));
        const rt = solid(beads, Object.assign({}, S0, { face: vgrad([[0, '#fff'], [1, '#f2a8c8']]), ex: [7, 9], sh: [5, 6], ew: 1.6, bev: 1.6, inner: null }));
        g.s = rt.s + g.s; g.box = grow(g.box, rt.box);
      }
      if (sg && !small) g.box = grow(g.box, boxOf([[map(sg.x + 104, 30), map(sg.x + 104, 60)]], 4));
      return g;
    });
    return picture(groups, 'n-side', F.who);
  },
  // planks, tall and square: grain, nails, an axe's chops, one split down the middle. The R has been cut and is going over
  timber: (F, small) => {
    const P = { W: 60, H: small ? 100 : 132, v: 24, h: small ? 21 : 25, c: 0, g: 9 }, T = TILT(-4, 0), word = setWord('TIMBER', P), rnd = rng(77);
    const S0 = { key: '#1c1004', kw: small ? 5 : 7, ex: small ? [4, 5] : [13, 17], exA: '#0c3023', exB: '#2f8a6a', exD: '#06180f', edge: '#fff3c4', ew: small ? 0 : 2.2, sh: small ? [0, 0] : [9, 11], bev: small ? 0 : 2.8, hi: '#fff8d8', lo: '#5a3408', loO: 0.55,
      face: vgrad([[0, '#fff0b8'], [0.5, '#ffcf6a'], [1, '#d08a2a']]) };
    const sets = small ? [[0, 6]] : [[0, 3], [3, 5], [5, 6]];
    const groups = sets.map(([a, b], gi) => {
      const gl = word.gl.slice(a, b), jig = gl.map(() => [(rnd() - 0.5) * 5, (rnd() - 0.5) * (small ? 0 : 7)]);
      const map = (x, y, g) => { const k = g ? gl.indexOf(g) : -1, j = k >= 0 ? jig[k] : [0, 0], cx = g ? g.x + g.w / 2 : 0, an = j[0] * Math.PI / 180, dx = x - cx, dy = y - P.H / 2; return T(cx + dx * Math.cos(an) - dy * Math.sin(an), P.H / 2 + dx * Math.sin(an) + dy * Math.cos(an) + j[1]); };
      const polys = flat(gl, map);
      let grain = '', nails = '', chops = '', split = '';
      for (const g of gl) {
        const M = (x, y) => map(x, y, g);
        if (!small) for (let y = 9; y < P.H; y += 13) { const o = rnd() * 6; grain += line([0, 0.25, 0.5, 0.75, 1].map((u) => M(g.x - 2 + (g.w + 4) * u, y + Math.sin(u * 5 + o) * 2.6 + o * 0.3))); }
        if (!small) for (const [nx, ny] of g.ch === 'I' ? [[0.5, 0.07], [0.5, 0.93]] : [[0.14, 0.07], [0.14, 0.93], [0.86, 0.07], [0.86, 0.93]]) { const q = M(g.x + g.w * nx, P.H * ny); if (g.ch === 'T' && ny > 0.5) continue; nails += `<circle cx="${R1(q[0])}" cy="${R1(q[1])}" r="2.6"/>`; }
      }
      if (!small) {
        const chop = (g, x, y, d = 1) => { const a = map(g.x + x, y, g), b = map(g.x + x + 16 * d, y + 8, g), c = map(g.x + x, y + 17, g), m = map(g.x + x + 12 * d, y + 8, g); chops += `<path d="M${pt(a)}L${pt(b)}L${pt(c)}Z" fill="#1c1004"/><path d="M${pt(a)}L${pt(m)}L${pt(map(g.x + x, y + 5, g))}Z" fill="#fff6d0"/>`; };
        for (const g of gl) { if (g.ch === 'T') { chop(g, (g.w - P.v) / 2 - 1, 62); chop(g, (g.w - P.v) / 2 - 1, 84); } if (g.ch === 'B') chop(g, -1, 54); if (g.ch === 'R') chop(g, -1, 96); if (g.ch === 'M') { const s = [[g.w / 2, P.H * 0.5 - 2], [g.w / 2 - 4, 78], [g.w / 2 + 3, 92], [g.w / 2 - 2, 108], [g.w / 2 + 1, P.H * 0.87]].map((q) => map(g.x + q[0], q[1], g)); split += line(s); } if (g.ch === 'E') { const s = [[g.w, 8], [g.w - 16, 12], [g.w - 26, 9], [g.w - 40, 14]].map((q) => map(g.x + q[0], q[1], g)); split += line(s); } }
      }
      const g = solid(polys, Object.assign({}, S0, { inner: () => `<path d="${grain}" fill="none" stroke="#a8641a" stroke-width="2.2" opacity="0.5"/><g fill="#3a2206">${nails}</g>${chops}${split ? `<path d="${split}" fill="none" stroke="#1c1004" stroke-width="4.5" stroke-linejoin="round"/><path d="${split}" fill="none" stroke="#fff6d0" stroke-width="1.4" stroke-linejoin="round" transform="translate(2.4 1)"/>` : ''}` }));
      if (!small && gi === 0) { // chips, off the axe
        const tg = gl[0]; g.s += [[-20, 60, 20], [-32, 78, -30], [-14, 92, 50], [-40, 54, 70]].map(([x, y, a]) => { const q = map(tg.x + (tg.w - P.v) / 2 + x, y, tg); return `<path d="M-6 -2.5L6 -3.5L7 2.5L-5 3.5Z" fill="#ffe08a" stroke="#1c1004" stroke-width="1.6" transform="translate(${R1(q[0])} ${R1(q[1])}) rotate(${a})"/>`; }).join('');
        g.box = grow(g.box, [g.box[0] - 30, g.box[1], g.box[0], g.box[3]]);
      }
      if (!small && gi === 2) { g.cls = 'fall'; const b = g.box; g.fall = [b[0] + 22, b[3] - 30]; }
      return g;
    });
    if (!small) { const f = groups[2], b = f.box; f.box = [b[0], b[1] - 6, b[2] + 64, b[3] + 26]; }
    const pic = picture(groups, 'n-timber', F.who);
    if (!small) { const f = groups[2].fall, p = pic.parts[2]; p.ox = R1(100 * (f[0] - pic.x) / pic.w); p.oy = R1(100 * (f[1] - pic.y) / pic.h); }
    return pic;
  },
  // a signal coming apart: square letters, a cyan ghost to the left and a pink one to the right, slices knocked sideways, dead pixels
  glitch: (F, small) => {
    const P = { W: 74, H: small ? 100 : 128, v: 23, h: small ? 20 : 23, c: 0, g: 9 }, T = TILT(-9, 0), word = setWord('GLITCH', P), w = word.w, H = P.H;
    const sets = small ? [[0, 6]] : [[0, 3], [3, 6]];
    const groups = sets.map(([a, b], gi) => {
      const gl = word.gl.slice(a, b), polys = flat(gl, (x, y) => T(x, y)), x0 = gl[0].x, x1 = gl[gl.length - 1].x + gl[gl.length - 1].w;
      const band = (y0, y1) => line([T(x0 - 60, y0), T(x1 + 90, y0), T(x1 + 90, y1), T(x0 - 60, y1)]) + 'Z';
      let scan = ''; for (let y = 4; y < H; y += 7) scan += line([T(x0 - 4, y), T(x1 + 4, y)]);
      const px = (x, y, s, col) => `<path d="${line([T(x, y), T(x + s, y), T(x + s, y + s), T(x, y + s)])}Z" fill="${col}"/>`;
      const dead = small ? '' : (gi === 0 ? [[x0 + 52, 0, 11], [x0 + 63, 11, 11], [x0 + 92, 104, 10]] : [[x0 + 60, 0, 11], [x0 + 196, 106, 11], [x0 + 207, 117, 11]]).map(([x, y, s]) => px(x, y, s, '#070318')).join('');
      const stray = small ? '' : (gi === 0 ? [[x0 - 26, 20, 9, '#36f2ff'], [x0 - 40, 34, 7, '#ff3fa4'], [x0 - 22, 96, 8, '#ff3fa4'], [x0 - 44, 108, 6, '#36f2ff']] : [[x1 + 16, 6, 10, '#ff3fa4'], [x1 + 32, 20, 8, '#36f2ff'], [x1 + 14, 70, 9, '#36f2ff'], [x1 + 30, 84, 12, '#ff3fa4'], [x1 + 50, 98, 7, '#fff'], [x1 + 48, 40, 6, '#ff3fa4']]).map((q) => px(...q)).join('');
      const g = solid(polys, { key: '#070318', kw: small ? 4 : 6, ex: small ? [4, 5] : [13, 17], exA: '#1a0f52', exB: '#3b22a8', exD: '#070318', edge: '#070318', ew: small ? 0 : 1, sh: small ? [0, 0] : [9, 11], bev: small ? 0 : 2.4, lo: '#1a6a98', loO: 0.5,
        face: vgrad([[0, '#ffffff'], [0.55, '#e6fdff'], [1, '#8ef4ff']]),
        back: (id) => `<use href="#${id}f" fill="#ff3fa4" stroke="#ff3fa4" stroke-width="${small ? 5 : 7}" stroke-linejoin="round" transform="translate(${small ? 5 : 11} ${small ? -4 : -9})"/><use href="#${id}f" fill="#36f2ff" stroke="#36f2ff" stroke-width="${small ? 5 : 7}" stroke-linejoin="round" transform="translate(${small ? -6 : -13} ${small ? 3 : 6})"/>`,
        inner: () => `<path d="${scan}" fill="none" stroke="#0a2a66" stroke-width="1.6" opacity="0.13"/>${dead}` });
      if (small) return g;
      // the slices: the whole letter drawn in bands, three of them knocked sideways
      const id = 'ft' + (++UID), cuts = gi === 0 ? [[-40, 30, 0], [30, 41, 9], [41, 90, 0], [90, 100, -8], [100, 190, 0]] : [[-40, 15, 0], [15, 26, -8], [26, 72, 0], [72, 83, 9], [83, 190, 0]];
      g.s = `<defs><g id="${id}w">${g.s}</g>${cuts.map((c, k) => `<clipPath id="${id}b${k}"><path d="${band(c[0] * H / 128, c[1] * H / 128)}"/></clipPath>`).join('')}</defs>${cuts.map((c, k) => `<g class="${c[2] ? 'slice s' + (k % 3) : ''}" style="--dx:${c[2]}px"><use href="#${id}w" clip-path="url(#${id}b${k})" transform="translate(${c[2]} 0)"/></g>`).join('')}${stray}`;
      g.box = [g.box[0] - 50, g.box[1], g.box[2] + 62, g.box[3]];
      return g;
    });
    return picture(groups, 'n-glitch', F.who);
  },
  // fat stems and hairlines, chrome with a horizon in it, and a ring of light hooked over the first letter
  halo: (F, small) => {
    const H = small ? 100 : 124, m = H / 2, T = TILT(-9, 0), hr = 5, sf = 4.5;
    const HL = {
      H: () => ({ w: 108, o: [[[0, 0], [50, 0], [50, sf], [41, sf], [41, m - hr / 2], [67, m - hr / 2], [67, sf], [58, sf], [58, 0], [108, 0], [108, sf], [99, sf], [99, H - sf], [108, H - sf], [108, H], [58, H], [58, H - sf], [67, H - sf], [67, m + hr / 2], [41, m + hr / 2], [41, H - sf], [50, H - sf], [50, H], [0, H], [0, H - sf], [9, H - sf], [9, sf], [0, sf]]], i: [] }),
      A: () => { const Hb = H - sf, L2 = (y) => 57 - 42 * y / Hb, R2 = (y) => 28 + 44 * y / Hb, ya = 29 / 86 * Hb, yb = H * 0.66; return { w: 114, o: [[[48, 0], [60, 0], [104, Hb], [114, Hb], [114, H], [62, H], [62, Hb], [72, Hb], [R2(yb + hr), yb + hr], [L2(yb + hr), yb + hr], [15, Hb], [26, Hb], [26, H], [0, H], [0, Hb], [6, Hb]]], i: [[[L2(ya), ya], [R2(yb), yb], [L2(yb), yb]]] }; },
      L: () => ({ w: 86, o: [[[0, 0], [50, 0], [50, sf], [41, sf], [41, H - hr], [72, H - hr], [79, H - 40], [86, H - 40], [86, H], [0, H], [0, H - sf], [9, H - sf], [9, sf], [0, sf]]], i: [] }),
      O: () => ({ w: 92, o: [ell(46, m, 46, m + 2.5, 44)], i: [ell(46, m, 15, m - 5, 36)] }),
    };
    const word = setWord('HALO', { W: 100, H, g: 9 }, HL), w = word.w;
    const S0 = { key: '#12123c', kw: small ? 5 : 7, ex: small ? [4, 5] : [13, 17], exA: '#23246e', exB: '#5a5cd8', exD: '#0c0c2a', edge: '#fff6d8', ew: small ? 0 : 2.4, sh: small ? [0, 0] : [9, 11], bev: small ? 0 : 2.4, hiO: 0.9, lo: '#2a2c7a',
      face: vgrad([[0, '#ffffff'], [0.3, '#ffe6a8'], [0.5, '#fff7e2'], [0.53, '#3c3ea8'], [0.62, '#8a8cff'], [0.86, '#e2e3ff'], [1, '#ffffff']]) };
    const sets = small ? [[0, 4]] : [[0, 2], [2, 4]];
    const groups = sets.map(([a, b], gi) => {
      const gl = word.gl.slice(a, b), polys = flat(gl, (x, y) => T(x, y));
      const S = Object.assign({}, S0);
      if (gi === 0) { // the ring: its far side behind the letter, its near side in front
        const cx = small ? 26 : 22, cy = small ? -8 : -12, rx = small ? 40 : 52, ry = small ? 9 : 13, an = -13 * Math.PI / 180, R = (a0, a1) => line(ell(0, 0, rx, ry, 22, a0, a1).map(([x, y]) => T(cx + x * Math.cos(an) - y * Math.sin(an), cy + x * Math.sin(an) + y * Math.cos(an))));
        const ring = (d) => `<path d="${d}" fill="none" stroke="#12123c" stroke-width="${small ? 9 : 13}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#ffd36a" stroke-width="${small ? 6 : 9}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#fffbe6" stroke-width="${small ? 2.4 : 3.6}" stroke-linecap="round"/>`;
        const c = T(cx, cy);
        S.back = () => `${small ? '' : `<ellipse cx="${R1(c[0])}" cy="${R1(c[1])}" rx="${rx + 26}" ry="${ry + 22}" fill="#ffe6a8" opacity="0.16"/><ellipse cx="${R1(c[0])}" cy="${R1(c[1])}" rx="${rx + 12}" ry="${ry + 10}" fill="#ffe6a8" opacity="0.2"/>`}${ring(R(Math.PI * 1.02, Math.PI * 1.98))}`;
        S.over = () => `${ring(R(0.02 * Math.PI, 0.98 * Math.PI))}${small ? '' : glint(...T(cx + rx - 6, cy - 16), 15) + glint(...T(cx - rx - 4, cy + 4), 8)}`;
      } else if (!small) S.over = () => glint(...T(w - 14, 10), 17) + glint(...T(w + 6, 34), 7, '#ffe6a8');
      const g = solid(polys, S);
      if (gi === 0) g.box = grow(g.box, boxOf([[T(-44, small ? -24 : -44), T(90, 0)]]));
      else if (!small) g.box = grow(g.box, boxOf([[T(w + 20, -10), T(w + 20, 40)]]));
      return g;
    });
    return picture(groups, 'n-halo', F.who);
  },
  // bell-bottomed blobs: every letter fat, round, wider at the foot and a little off the beat; molten inside
  'lava-lamp-larry': (F, small) => {
    const P = { W: 66, H: 100, v: 27, h: 25, c: 15, g: 5 }, T = TILT(-6, 0), rows = small ? [['LAVA LAMP LARRY', 1, 0, 0]] : [['LAVA LAMP', 0.6, 6, 0], ['LARRY', 1, 0, 70]];
    const groups = rows.map(([str, sc, ox, oy], ri) => {
      const word = setWord(str, P), w = word.w, gl = word.gl.filter((g) => g.ch !== ' ');
      const map = (x, y, g) => { const k = gl.indexOf(g), cx = g.x + g.w / 2, fl = 0.86 + 0.26 * (y / P.H), bob = small ? 0 : (k % 2 ? 4 : -3), an = (small ? 0 : (k % 2 ? 2.6 : -2.2)) * Math.PI / 180, dx = (x - cx) * fl, dy = y - 60; return T(ox + (cx + dx * Math.cos(an) - dy * Math.sin(an)) * sc, oy + (60 + dx * Math.sin(an) + dy * Math.cos(an) + bob) * sc); };
      const polys = flat(roundGl(cutGl(gl, 18), 16, 4), map);
      // what moves inside: slow blobs of the lamp
      const blob = (u, y, rx, ry, col, k) => { const q = T(ox + u * w * sc, oy + y * sc); return `<ellipse class="lava l${k}" cx="${R1(q[0])}" cy="${R1(q[1])}" rx="${R1(rx * sc)}" ry="${R1(ry * sc)}" fill="${col}"/>`; };
      const inner = small ? '' : [[0.08, 88, 30, 24, '#fff06a', 0], [0.3, 20, 26, 20, '#ffe14a', 1], [0.52, 92, 34, 22, '#fff06a', 2], [0.74, 30, 28, 22, '#ffd23a', 0], [0.95, 84, 30, 24, '#fff06a', 1], [0.2, 60, 16, 13, '#ff5aa8', 2], [0.63, 58, 18, 14, '#ff5aa8', 1], [0.86, 4, 20, 14, '#ff5aa8', 0]].map((q) => blob(...q)).join('');
      const S = { key: '#1e0a36', kw: small ? 5 : 7, ex: small ? [4, 5] : [13 * (ri ? 1 : 0.8), 17 * (ri ? 1 : 0.8)], exA: '#3a1466', exB: '#8a3ae0', exD: '#16062a', edge: '#ffe9a0', ew: small ? 0 : 2.2, sh: small ? [0, 0] : [9, 11], bev: small ? 0 : 3, hiO: 0.8, lo: '#a01a5a', loO: 0.45,
        face: vgrad([[0, '#ffd23a'], [0.45, '#ff8a2a'], [0.8, '#ff4a6a'], [1, '#d83a9a']]), inner: () => inner };
      const g = solid(polys, S);
      if (!small && ri === 1) { // loose bubbles
        const bub = [[w + 26, 16, 13], [w + 44, 46, 8], [w + 20, -14, 6], [-22, 30, 7]].map(([x, y, r]) => turn(ell(ox + x * sc, oy + y * sc, r, r * 1.08, 18).map((q) => T(q[0], q[1])), true));
        const bs = solid(bub, Object.assign({}, S, { ex: [6, 8], sh: [5, 6], inner: null, ew: 1.6, bev: 2 })); g.s += bs.s; g.box = grow(g.box, bs.box);
      }
      return g;
    });
    return picture(groups, 'n-larry', F.who);
  },
  // the wordmark's own letters, grown heavy and very tall: gold on black, cracked, the biggest of the seven
  'the-degenerate': (F, small) => {
    const P = { W: 58, H: small ? 100 : 176, v: 23, h: small ? 20 : 27, c: 13, g: 6 }, T = TILT(-12, 0), rnd = rng(1313);
    const gold = vgrad([[0, '#fffdf0'], [0.24, '#ffe08a'], [0.5, '#ffd36a'], [0.53, '#7a4400'], [0.64, '#e89a1c'], [0.9, '#ffe9a0'], [1, '#fff6cc']]);
    const S0 = { key: '#050208', kw: small ? 5 : 8, ex: small ? [4, 5] : [17, 22], exA: '#000000', exB: '#33210c', exD: '#000', edge: '#ff3fa4', ew: small ? 0 : 2.6, sh: small ? [0, 0] : [10, 12], sho: 0.8, bev: small ? 0 : 3, hiO: 0.9, lo: '#5a2e00', loO: 0.6, face: gold };
    const word = setWord(small ? 'THE DEGENERATE' : 'DEGENERATE', P);
    const sets = small ? [[0, word.gl.length]] : [[0, 5], [5, 10]];
    const groups = sets.map(([a, b], gi) => {
      const gl = word.gl.slice(a, b), polys = flat(gl, (x, y) => T(x, y)), x0 = gl[0].x, x1 = gl[gl.length - 1].x + gl[gl.length - 1].w;
      let cr = '', chips = '';
      if (!small) for (const [u, top, len] of gi === 0 ? [[0.16, 1, 0.7], [0.5, 0, 0.55], [0.86, 1, 0.5]] : [[0.1, 0, 0.6], [0.44, 1, 0.75], [0.8, 0, 0.5], [0.95, 1, 0.4]]) {
        let x = x0 + (x1 - x0) * u, y = top ? -2 : P.H + 2; const pts = [[x, y]], n = 5 + Math.floor(rnd() * 3);
        for (let k = 0; k < n; k++) { x += (rnd() - 0.5) * 34; y += (top ? 1 : -1) * P.H * len / n; pts.push([x, y]); if (k === 1 || k === 3) { const bx = x + (rnd() > 0.5 ? 1 : -1) * (14 + rnd() * 16), by = y + (top ? 1 : -1) * (10 + rnd() * 14); cr += line([T(x, y), T(bx, by)]); } }
        cr += line(pts.map((q) => T(q[0], q[1])));
        chips += `<path d="${line([T(pts[0][0] - 9, pts[0][1]), T(pts[0][0] + 10, pts[0][1]), T(pts[1][0], pts[0][1] + (top ? 15 : -15))])}Z" fill="#050208"/>`;
      }
      const S = Object.assign({}, S0, { inner: () => (cr ? `<path d="${cr}" fill="none" stroke="#fff3c0" stroke-width="2" stroke-linejoin="bevel" transform="translate(2.6 1.6)" opacity="0.9"/><path d="${cr}" fill="none" stroke="#050208" stroke-width="4.4" stroke-linejoin="bevel"/>${chips}` : '') });
      if (!small) S.over = () => (gi === 0 ? glint(...T(x0 + 18, 16), 22) : glint(...T(x1 - 10, 12), 26) + glint(...T(x1 + 12, 44), 9, '#ffd36a'));
      const g = solid(polys, S);
      if (!small && gi === 0) { // THE, on its own black slab over the corner
        const tw = setWord('THE', Object.assign({}, BASE, { g: 10 })), sc = 0.46, ox = 6, oy = -64, m2 = (x, y) => T(ox + x * sc, oy + y * sc);
        const slab = [[-22, -18], [tw.w + 34, -18], [tw.w + 16, 118], [-40, 118]].map((q) => m2(q[0], q[1]));
        const the = solid(flat(tw.gl, m2), { key: '#050208', kw: 3, ex: [3, 4], exA: '#5a2e00', exB: '#8a4a00', exD: '#050208', face: gold, bev: 1.4 });
        g.s += `<path d="${line(slab)}Z" fill="#ff3fa4" transform="translate(6 7)"/><path d="${line(slab)}Z" fill="#050208" stroke="#ffd36a" stroke-width="3" stroke-linejoin="round"/>${the.s}`;
        g.box = grow(g.box, boxOf([slab], 10));
      }
      if (!small && gi === 1) g.box = grow(g.box, boxOf([[T(x1 + 26, -20), T(x1 + 26, 60)]]));
      return g;
    });
    return picture(groups, 'n-degen', F.who);
  },
};

// ------------------------------------------------------------------------------------------------ the smaller lettering
// a title on its slab: dark letters on the foe's colour, a second slab behind
export function slab(text, F) {
  const P = { W: 58, H: 100, v: 22, h: 19, c: 9, g: 9 }, T = TILT(-12, 0), word = setWord(text, P), w = word.w;
  const pl = [[-34, -26], [w + 46, -26], [w + 22, 126], [-58, 126]].map((q) => T(q[0], q[1]));
  const s = `<path d="${line(pl)}Z" fill="#06020e" opacity="0.7" transform="translate(14 16)"/><path d="${line(pl)}Z" fill="${F.c2}" stroke="${DARK}" stroke-width="5" stroke-linejoin="round" transform="translate(8 9)"/><path d="${line(pl)}Z" fill="${F.c1}" stroke="${DARK}" stroke-width="5" stroke-linejoin="round"/><path d="${line([pl[0], pl[1]])}" stroke="#fff" stroke-width="5" opacity="0.55" transform="translate(-4 8)"/><path d="${dOf(flat(word.gl, (x, y) => T(x, y)))}" fill="${DARK}"/>`;
  const b = boxOf([pl], 4);
  return picture([{ s, box: [b[0], b[1], b[2] + 14, b[3] + 16] }], 'fcslab', text);
}
// the line, shouted: heavy capitals on a torn plate, over as few lines as make it biggest
export function plate(text, F, max = 3) {
  const P = { W: 56, H: 100, v: 21, h: 18, c: 9, g: 8 }, lead = 34, words = String(text).split(' '), boxW = 930, boxH = 236, rnd = rng(text.length * 131 + text.charCodeAt(0));
  let best = null;
  // the biggest letters win; a break after a full stop or a comma is worth a little size
  const tryRows = (rows) => { const sets = rows.map((r) => setWord(r, P)), w = Math.max(...sets.map((s) => s.w)), h = rows.length * P.H + (rows.length - 1) * lead, sc = Math.min(boxW / w, boxH / h, 0.86), score = sc * (1 + 0.12 * rows.slice(0, -1).filter((r) => /[.,!?]$/.test(r)).length / Math.max(1, rows.length - 1)); if (!best || score > best.score * 1.02) best = { rows, sets, w, h, sc, score }; };
  const split = (n, from = 0, acc = []) => { if (n === 1) { tryRows([...acc, words.slice(from).join(' ')]); return; } for (let k = from + 1; k <= words.length - (n - 1); k++) split(n - 1, k, [...acc, words.slice(from, k).join(' ')]); };
  for (let n = 1; n <= Math.min(max, words.length); n++) split(n);
  const { sets, w, h } = best, px = 44, py = 30, T = TILT(-8, 0);
  // the plate: paper, torn down its right side and along the bottom
  const edge = [[-px, -py]]; for (let x = -px + 40; x < w + px; x += 46) edge.push([x, -py + (rnd() - 0.5) * 7]);
  for (let y = -py; y <= h + py; y += 17) edge.push([w + px + (rnd() - 0.2) * 20, y]);
  for (let x = w + px - 30; x > -px; x -= 38) edge.push([x, h + py + (rnd() - 0.5) * 10]);
  edge.push([-px - 10, h + py]);
  const pl = edge.map((q) => T(q[0], q[1] * 1)), letters = sets.map((s, k) => dOf(flat(s.gl, (x, y) => T(x, y + k * (P.H + lead))))).join('');
  // the marks of speech: two wedges hung on the corner
  const qm = (x, y, sc = 1) => [0, 30].map((dx) => 'M' + [[x + dx, y + 40 * sc], [x + dx, y + 12 * sc], [x + dx + 12 * sc, y - 6 * sc], [x + dx + 24 * sc, y - 6 * sc], [x + dx + 16 * sc, y + 14 * sc], [x + dx + 24 * sc, y + 14 * sc], [x + dx + 24 * sc, y + 40 * sc]].map((q) => pt(T(q[0], q[1]))).join('L') + 'Z').join('');
  const s = `<path d="${line(pl)}Z" fill="#06020e" opacity="0.75" transform="translate(18 20)"/><path d="${line(pl)}Z" fill="${F.c2}" stroke="${DARK}" stroke-width="6" stroke-linejoin="round" transform="translate(10 11)"/><path d="${line(pl)}Z" fill="#fff8ea" stroke="${DARK}" stroke-width="6" stroke-linejoin="round"/><path d="${line([T(-px + 6, -py + 8), T(-px + 6, h + py - 8)])}" stroke="${F.c1}" stroke-width="12"/><path d="${letters}" fill="${DARK}"/><path d="${qm(-px - 26, -py - 30, 1.5)}" fill="${F.c1}" stroke="${DARK}" stroke-width="6" stroke-linejoin="round"/>`;
  const b = boxOf([pl], 5), pic = picture([{ s, box: [b[0] - 34, b[1] - 46, b[2] + 20, b[3] + 22] }], 'fcplate', text);
  pic.cap = P.H / pic.h; return pic; // cap: a capital's height as a share of the picture's
}
// a word in the plain heavy letters with a short extrude: the car's name, SLIP TAKEN. tone: [stops, wall, wall, edge]
function heavy(text, tone, opt = {}) {
  const P = Object.assign({}, BASE, opt.P || {}), T = TILT(opt.skew == null ? -10 : opt.skew, opt.rot || 0), deep = opt.deep || 1, rows = Array.isArray(text) ? text : [[text, 1, 0, 0]];
  return rows.map(([str, sc, ox, oy, rot = 0]) => {
    const word = setWord(str, P), a = rot * Math.PI / 180, map = (x, y) => { const X = ox + x * sc, Y = oy + y * sc; return T(X * Math.cos(a) - (Y - oy) * Math.sin(a), oy + X * Math.sin(a) + (Y - oy) * Math.cos(a)); };
    const g = solid(flat(word.gl, map), Object.assign({ key: opt.key || DARK, kw: 6 * deep, ex: [9 * deep, 12 * deep], exA: tone[1], exB: tone[2], exD: opt.key || DARK, edge: tone[3], ew: tone[3] ? 2 * deep : 0, sh: [7 * deep, 8 * deep], bev: 2.2 * deep, face: vgrad(tone[0]) }, opt.S ? opt.S(word, map) : {}));
    g.word = word; g.map = map; return g;
  });
}
const GOLD = [[[0, '#fffdf0'], [0.45, '#ffd36a'], [1, '#ff9a3a']], '#7a1450', '#d02a86', '#fff3b0'];
const STEEL = [[[0, '#f2f5ff'], [0.5, '#9aa6cc'], [1, '#5a6490']], '#3a0a16', '#8a1830', '#ff4f6a'];
export function carName(name, F) { return picture(heavy(name, [[[0, '#ffffff'], [0.5, '#fff4dc'], [1, F.c1]], '#1a0a2e', '#3a1a5e', F.c1], { deep: 0.75 }), 'fccn', name); }
// SLIP TAKEN, in gold over the slip's own pink; SLIP LOST, in cold steel, cracked, the second word sagging
export function slipWord(won) {
  const rnd = rng(won ? 5 : 9);
  const gs = heavy(won ? [['SLIP', 0.78, 0, 20], ['TAKEN', 1, 206, 0]] : [['SLIP', 0.78, 0, 20], ['LOST', 1, 206, 0]], won ? GOLD : STEEL, { deep: 1.1, skew: -10, S: won ? null : (word, map) => {
    let cr = ''; for (const u of [0.22, 0.61, 0.9]) { let x = word.w * u, y = -2; const pts = [[x, y]]; for (let k = 0; k < 5; k++) { x += (rnd() - 0.5) * 26; y += 15 + rnd() * 8; pts.push([x, y]); } cr += line(pts.map((q) => map(q[0], q[1]))); }
    return { inner: () => `<path d="${cr}" fill="none" stroke="#f2f5ff" stroke-width="1.6" transform="translate(2 1.2)"/><path d="${cr}" fill="none" stroke="#1a0612" stroke-width="3.6" stroke-linejoin="bevel"/>` };
  } });
  if (won) { const g = gs[1], b = g.box; g.s += glint(b[0] + 26, b[1] + 18, 24) + glint(b[2] - 40, b[1] + 30, 15, '#fff3b0') + glint(b[0] + 6, b[3] - 40, 9); }
  return picture(gs, won ? 'fcslip won' : 'fcslip lost', won ? 'SLIP TAKEN' : 'SLIP LOST');
}
// the name, big (its groups as layers that land one by one) or on one line
const made = new Map();
export function name(F, small = false) { const k = F.id + (small ? '-s' : ''); if (!made.has(k)) made.set(k, (NAMES[F.id] || ((f) => picture(heavy(f.who, GOLD), 'n-plain', f.who)))(F, small)); return made.get(k); }
export const compact = (F, cls = '') => oneSvg(name(F, true), 'ftn ' + cls);
// a car's name as a tag (the outro's road)
export const tag = (text, F) => layersHtml(carName(text, F), 'fccarname');

// ------------------------------------------------------------------------------------------------ the cards
// the burst behind a name as it lands: wedges out of one point
function burst(F) { const rnd = rng(F.id.length * 7 + 3); let d = ''; for (let k = 0; k < 22; k++) { const a = k / 22 * Math.PI * 2 + rnd() * 0.16, w = 0.025 + rnd() * 0.04, r0 = 170 + rnd() * 90, r1 = 560 + rnd() * 260; d += `M${R1(Math.cos(a - w) * r0)} ${R1(Math.sin(a - w) * r0 * 0.6)}L${R1(Math.cos(a) * r1)} ${R1(Math.sin(a) * r1 * 0.6)}L${R1(Math.cos(a + w) * r0)} ${R1(Math.sin(a + w) * r0 * 0.6)}Z`; } return `<svg class="fcburst" viewBox="-820 -500 1640 1000" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="${F.c1}"/><path d="${d}" fill="#fff" transform="rotate(8) scale(0.8)" opacity="0.8"/></svg>`; }
// a stack of pieces on a stage 1000 wide: each { html(style), w, h (stage units), x, gap (to the one above; may be negative),
// level }. The stack climbs to the right as one (deg), so each piece nests under the one above; a level piece (the car)
// stands flat under the stack's low corner
function stage(pieces, cls, F, deg = -5) {
  const a = deg * Math.PI / 180, co = Math.cos(a), si = Math.sin(a), tilt = [], level = [];
  let y = 0; for (const p of pieces) { if (p.level) { level.push(p); continue; } y += p.gap || 0; tilt.push(Object.assign({ y, x: 0 }, p, { y })); y += p.h; }
  const Hg = y; let top = 1e9, bottom = -1e9;
  for (const r of tilt) for (const [cx, cy] of [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]]) { const Y = cx * si + cy * co; top = Math.min(top, Y); bottom = Math.max(bottom, Y); }
  const last = tilt[tilt.length - 1]; let ly = last.x * si + (last.y + last.h) * co; const flat = level.map((p) => { ly += p.gap || 0; const r = Object.assign({ x: 0 }, p, { y: ly }); ly += p.h; return r; });
  const total = Math.round(Math.max(bottom, ly) - top);
  return `<div class="fcstage ${cls}" style="--sh:${total};aspect-ratio:1000/${total};--c1:${F.c1};--c2:${F.c2}"><div class="fctilt" style="top:${R1(-100 * top / total)}%;height:${R1(100 * Hg / total)}%;rotate:${deg}deg">${tilt.map((r) => r.html(`left:${R1(r.x / 10)}%;top:${R1(100 * r.y / Hg)}%;width:${R1(r.w / 10)}%;`)).join('')}</div>${flat.map((r) => r.html(`left:${R1(r.x / 10)}%;top:${R1(100 * (r.y - top) / total)}%;width:${R1(r.w / 10)}%;`)).join('')}</div>`;
}
// a picture sized for the stage: as wide as maxW unless that makes it taller than maxH
const fit = (pic, maxW, maxH) => { const w = Math.min(maxW, maxH * pic.w / pic.h); return { w, h: w * pic.h / pic.w }; };
// the intro's words. bits: car (the car's picture from the side, markup), carName, badge (its class, markup)
export function intro(F, bits) {
  const nm = name(F), ti = slab(F.title, F), pl = plate(F.line, F), cn = carName(bits.carName, F);
  const n = fit(nm, 1000, F.boss ? 440 : 400), t = fit(ti, 700, 60), p = fit(pl, 1000, 262), c = fit(cn, 300, 46);
  return burst(F) + stage([
    { html: (st) => layersHtml(ti, 'fctitle', st), w: t.w, h: t.h, x: F.boss ? 250 : 10 },
    { html: (st) => layersHtml(nm, 'fcname', st), w: n.w, h: n.h, gap: F.boss ? -40 : 4 },
    { html: (st) => layersHtml(pl, 'fcline', st), w: p.w, h: p.h, x: 26, gap: -16 },
    { html: (st) => `<div class="fccar" style="${st}"><div class="fcride">${bits.car}</div><div class="fcwho" style="width:${R1(100 * c.w / 760)}%">${layersHtml(cn, 'fccarname')}${bits.badge || ''}</div></div>`, w: 760, h: 152, x: 6, gap: -42, level: true },
  ], 'fcintro' + (F.boss ? ' boss' : ''), F);
}
// the outro's words: SLIP TAKEN or SLIP LOST, and what the foe says about it
export function outro(won, F, text) {
  const sw = slipWord(won), pl = plate(text, F), s = fit(sw, 960, 200), p = fit(pl, 1000, 376);
  return stage([
    { html: (st) => layersHtml(sw, 'fcname', st), w: s.w, h: s.h },
    { html: (st) => layersHtml(pl, 'fcline', st), w: p.w, h: p.h, x: 24, gap: -10 },
  ], 'fcoutro ' + (won ? 'won' : 'lost'), F);
}

// the stylesheet comes with the lettering: ready resolves when both are in
export const ready = new Promise((ok) => {
  if (typeof document === 'undefined' || document.getElementById('foecards-css')) { ok(); return; }
  const l = document.createElement('link'); l.id = 'foecards-css'; l.rel = 'stylesheet'; l.href = 'css/foecards.css?v=' + VERSION; l.onload = l.onerror = () => ok(); document.head.appendChild(l);
});
