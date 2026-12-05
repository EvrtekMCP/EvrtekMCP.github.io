// DEGEN DRIFT: the achievements' icons (12-01), drawn in code in the emblems' language (js/emblems.js): neon lines on a deep violet
// panel, inside a frame that says the tier (an octagon of copper, a hexagon of chrome, a toothed seal of gold, the DEGENERATE fire).
// One glyph for every id in js/ach/list.js, on a -18..18 grid, bold enough for 40 px; no filters, so a hundred of them scroll freely.
// The colours are CSS variables (css/ach.css), so one not earned yet is the same drawing in the dark.
import { letters } from '../art.js?v=1.2.8';

const f = (n) => +n.toFixed(2);
const V = (c) => `var(--a${c})`; // w white, c cyan, p pink, g gold, o orange, v violet, r red, n green, k the panel's dark
const S = (d, c = 'w', w = 3, x = '') => `<path d="${d}" fill="none" stroke="${V(c)}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const F = (d, c = 'w', x = '') => `<path d="${d}" fill="${V(c)}" ${x}/>`;
const O = (x, y, r, c = 'w') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${V(c)}"/>`;
const C = (x, y, r, c = 'w', w = 3, x2 = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${V(c)}" stroke-width="${w}" ${x2}/>`;
const R = (x, y, w, h, c = 'w', r = 1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${V(c)}"/>`;
const G = (t, s) => `<g transform="${t}">${s}</g>`;
// a number or a word in the house letters, centred on (x, y), h tall
// (small, its zeros go without their slash)
const T = (t, x, y, h, c = 'w', w = 2.2) => { const L = letters(String(t).replace(/0/g, h < 17 ? 'O' : '0'), 1.7), k = h / 10; return `<g transform="translate(${f(x - L.w * k / 2)} ${f(y - h / 2)}) scale(${f(k)})"><path d="${L.d}" fill="none" stroke="${V(c)}" stroke-width="${f(w)}" stroke-linecap="square" stroke-linejoin="miter"/></g>`; };
const star = (x, y, r, c = 'g') => { let d = ''; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.44 : r; d += `${k ? 'L' : 'M'}${f(x + q * Math.cos(a))} ${f(y + q * Math.sin(a))}`; } return F(d + 'Z', c); };
const spark = (x, y, r, c = 'w') => F(`M${x} ${y - r}L${f(x + r * 0.28)} ${f(y - r * 0.28)}L${x + r} ${y}L${f(x + r * 0.28)} ${f(y + r * 0.28)}L${x} ${y + r}L${f(x - r * 0.28)} ${f(y + r * 0.28)}L${x - r} ${y}L${f(x - r * 0.28)} ${f(y - r * 0.28)}Z`, c);
// a car from the side (34 wide), nose to the right
const car = (x = 0, y = 0, k = 1, c = 'p') => G(`translate(${x} ${y}) scale(${k})`, F('M-17 5V0L-15.5-4L-17.5-9H-10.5L-8.5-4H-5L1-9H8L13-4L17-2V5Z', c) + O(-9, 5, 4, 'k') + O(9.5, 5, 4, 'k') + O(-9, 5, 2.7, 'w') + O(9.5, 5, 2.7, 'w'));
// a car from above, turned
const top = (x, y, a, c = 'c', k = 1) => G(`translate(${x} ${y}) rotate(${a}) scale(${k})`, R(-5, -9, 10, 18, c, 3) + R(-3.5, -4, 7, 3.5, 'k', 1) + R(-3.5, 4, 7, 2.5, 'k', 1));
// one chain link
const link = (x, y, a, c = 'c', L = 7, r = 4) => G(`translate(${x} ${y}) rotate(${a})`, `<rect x="${-L}" y="${-r}" width="${2 * L}" height="${2 * r}" rx="${r}" fill="none" stroke="${V(c)}" stroke-width="3"/>`);
const peak = (d, c) => F(d, c);
const camera = (x = 0, y = 0, k = 1, c = 'w') => G(`translate(${x} ${y}) scale(${k})`, F('M-6-12H6L8-8H14A3 3 0 0 1 17-5V8A3 3 0 0 1 14 11H-14A3 3 0 0 1-17 8V-5A3 3 0 0 1-14-8H-8Z', c) + O(0, 1, 7.5, 'k') + O(0, 1, 4.6, 'c') + O(12, -4, 1.6, 'p'));
const coin = (x, y, r, c = 'g') => O(x, y, r, c) + C(x, y, r * 0.62, 'k', 1.5);
const wheel = (x, y, r, c = 'w') => C(x, y, r, c, 3.5) + [0, 72, 144, 216, 288].map((a) => S(`M${x} ${y}V${f(y - r + 1)}`, 'g', 2, `transform="rotate(${a} ${x} ${y})"`)).join('');
const flame = (x, y, k, c = 'o', c2 = 'g') => G(`translate(${x} ${y}) scale(${k})`, F('M0-17C3-11 11-8 11 3C11 11 6 16 0 16C-6 16-11 11-11 3C-11-2-8-4-7-8C-4-6-3-4-3-2C0-6 1-11 0-17Z', c) + F('M0-3C2 1 6 3 6 8C6 12 3 15 0 15C-3 15-6 12-6 8C-6 5-4 4-4 2C-2 3-2 4-1 5C0 2 0 0 0-3Z', c2));
const crown = (x, y, k, c = 'g') => G(`translate(${x} ${y}) scale(${k})`, F('M-14 8L-16-7L-8 0L0-11L8 0L16-7L14 8Z', c) + O(-16, -8, 2, 'p') + O(16, -8, 2, 'p') + O(0, -12, 2.4, 'c') + R(-14, 9.5, 28, 3, c, 0.5));
const heart = (x, y, k, c = 'p') => G(`translate(${x} ${y}) scale(${k})`, F('M0 9L-9 0C-13-5-8-11-4-9C-2-8-1-7 0-5C1-7 2-8 4-9C8-11 13-5 9 0Z', c));
const arrow = (d, head, c = 'c', w = 4) => S(d, c, w) + F(head, c);
const note = (x, y, k, c = 'c') => G(`translate(${x} ${y}) scale(${k})`, S('M-6 9V-10L9-13V6', c, 3) + `<ellipse cx="-9" cy="9.5" rx="4.5" ry="3.4" fill="${V(c)}"/><ellipse cx="6" cy="6.5" rx="4.5" ry="3.4" fill="${V(c)}"/>`);
const chevs = (n, y = 10, c = 'c') => Array.from({ length: n }, (_, i) => S(`M-8 ${y + i * 4.5 - 4}L0 ${y + i * 4.5}L8 ${y + i * 4.5 - 4}`, c, 2.6)).join('');
const plate = (t, c = 'w') => `<rect x="-17" y="-9" width="34" height="18" rx="3" fill="${V('k')}" stroke="${V(c)}" stroke-width="2.6"/>` + T(t, 0, 0, 10, c, 2.3);
const doc = (c = 'p') => F('M-10-15H10V15H-10Z', c) + S('M-6-9H6M-6-4H6M-6 1H2', 'k', 2);

const GLYPH = {
  // the road
  'first-run': () => S('M-16-13V9', 'w', 3) + S('M-15-11L12-16', 'p', 3.4) + car(1, 7, 0.86, 'c'),
  'open-canyon': () => O(6, -8, 7, 'g') + F('M-17 13V1H-14V-6H-5V1H-2V13Z', 'o') + F('M1 13V-3H4V-9H11V-3H15V13Z', 'r') + S('M-17 14H17', 'o', 2),
  'open-mountain': () => F('M0-17L8-6H4L11 3H6L14 12H-14L-6 3H-11L-4-6H-8Z', 'n') + R(-2, 12, 4, 5, 'o'),
  'open-neon': () => R(-16, -4, 9, 19, 'v') + R(-5, -15, 10, 30, 'c') + R(7, -8, 9, 23, 'p') + [[-13.5, 0], [-13.5, 5], [-2, -10], [2, -10], [-2, -5], [2, -5], [-2, 0], [2, 0], [10, -3], [10, 2]].map(([x, y]) => R(x - 1, y, 2, 2.6, 'k', 0)).join(''),
  'open-summit': () => peak('M0-15L17 13H-17Z', 'v') + peak('M0-15L7-3.500L3-1L0-5L-3-1L-7-3.500Z', 'w'),
  'open-caldera': () => F('M-6-3H6L16 14H-16Z', 'r') + F('M-6-3H6L4 1L2 9L0 3L-3 7L-4 1Z', 'g') + S('M-5-8Q-9-13-6-16M0-8V-16M5-8Q10-12 7-16', 'o', 3),
  'open-starway': () => O(0, 1, 9, 'v') + `<ellipse cx="0" cy="1" rx="17" ry="5" fill="none" stroke="${V('c')}" stroke-width="2.8" transform="rotate(-18 0 1)"/>` + star(11, -11, 5) + star(-12, -10, 3, 'w'),
  'all-courses': () => S('M-13 10C-18 2-13-6-6-5C0-4-1-13 6-14C14-15 17-8 14-2C11 3 15 8 9 12C3 15-9 15-13 10Z', 'c', 3.2) + T('28', 1, 3, 10, 'g', 2),
  'level-10': () => T('10', 0, -5, 15, 'w') + chevs(1, 11),
  'level-25': () => T('25', 0, -6, 14, 'w') + chevs(2, 9),
  'level-50': () => T('50', 0, -2, 14, 'w') + S('M-18 2L-13 9M-18-5L-13 2M18 2L13 9M18-5L13 2', 'p', 3) + S('M-6 13H6', 'c', 3),
  'level-75': () => T('75', 0, 4, 14, 'w') + crown(0, -10, 0.5),
  'level-100': () => C(0, 0, 16, 'g', 2.5) + [0, 45, 90, 135, 180, 225, 270, 315].map((a) => S('M0-14V-18', 'g', 2.6, `transform="rotate(${a})"`)).join('') + T('100', 0, 0, 11, 'w'),
  'km-42': () => T('42', 0, -7, 13, 'w') + F('M-5 2H5L14 16H-14Z', 'v') + S('M0 4V6M0 9V11.500M0 14V16', 'g', 2.2),
  'km-500': () => F('M0-17C5-8 12-2 12 6A12 11 0 0 1-12 6C-12-2-5-8 0-17Z', 'g') + T('500', 0, 6, 8.5, 'k', 2),
  'drift-hour': () => C(0, 0, 11, 'w', 3) + S('M0-6V0L5 3', 'c', 3) + S('M-17 7A18 18 0 0 1-17-7M17-7A18 18 0 0 1 17 7', 'p', 3),
  // stars
  'star-1': () => star(0, 1, 17),
  'three-1': () => F('M0-8C5-13 15-10 14 1C13 10 7 16 4 15C1 14-1 14-4 15C-7 16-13 10-14 1C-15-10-5-13 0-8Z', 'r') + S('M0-8C0-13 2-15 5-16', 'o', 2.6) + F('M3-13C7-18 13-16 13-15C11-11 6-11 3-13Z', 'n') + S('M-9-2C-9-5-7-6-5-6', 'w', 2),
  'stars-harbour': () => C(0, -12, 3.5, 'c', 3) + S('M0-8V14M-7-3H7M-14 4C-13 11-7 14 0 14C7 14 13 11 14 4', 'c', 3.4) + F('M-17 8L-14 1L-9 7Z', 'c') + F('M17 8L14 1L9 7Z', 'c'),
  'stars-canyon': () => S('M0 15V-13M-11-5V1C-11 5-8 6-4 6H0M11-8V-3C11 1 8 2 4 2H0', 'n', 5.5) + S('M-12 16H12', 'o', 2.6),
  'stars-mountain': () => C(0, 0, 15, 'o', 3) + C(0, 0, 10, 'g', 2.2) + C(0, 0, 5.5, 'g', 2.2) + O(0, 0, 2, 'o') + S('M0 0L12-9', 'k', 2),
  'stars-neon': () => G('rotate(38)', O(0, -9, 7, 'p') + S('M-6-10H6M-6.5-6H6.500M-5-13H5', 'k', 1.4) + F('M-5-2H5L3 17H-3Z', 'w') + R(-6, -3.5, 12, 3, 'c')),
  'stars-summit': () => F('M-2 0L16 15H-17Z', 'v') + S('M0 1V-16', 'w', 3) + F('M1-16L15-11L1-6Z', 'p'),
  'stars-caldera': () => flame(0, 0, 1),
  'stars-starway': () => star(7, -6, 10) + S('M-1 2L-15 14M-4-5L-16 4M4 7L-5 16', 'c', 3),
  'stars-all': () => S('M-14 8L-7-9L3-4L13-13M3-4L8 10L-14 8', 'v', 1.8) + star(-14, 8, 4.5) + star(-7, -9, 4) + star(3, -4, 5.5) + star(13, -13, 4) + star(8, 10, 4.5),
  'deg-1': () => wheel(0, 4, 11) + crown(0, -12, 0.46),
  'deg-worlds': () => C(0, 0, 14, 'c', 2.6) + `<ellipse cx="0" cy="0" rx="6" ry="14" fill="none" stroke="${V('c')}" stroke-width="2"/>` + S('M-14 0H14', 'c', 2) + flame(0, 2, 0.6),
  'deg-all': () => F('M-13-4C-13-13-7-17 0-17C7-17 13-13 13-4C13 2 10 4 9 7V13H-9V7C-10 4-13 2-13-4Z', 'w') + O(-5.5, -4, 4, 'k') + O(5.5, -4, 4, 'k') + O(-5.5, -4, 1.5, 'p') + O(5.5, -4, 1.5, 'p') + F('M0 0L2.5 5H-2.500Z', 'k') + S('M-4 9V13M0 9V13M4 9V13', 'k', 1.6),
  // skill
  'mult-5': () => T('×5', 0, 0, 19, 'c', 2),
  'mult-10': () => C(0, 0, 16, 'p', 3) + T('×10', 0, 0, 12, 'g', 2.2),
  'chain-10': () => G('rotate(-30)', link(-7, 0, 0, 'c', 9, 5.5) + link(7, 0, 0, 'p', 9, 5.5)),
  'chain-30': () => `<rect x="-16" y="-11" width="32" height="22" rx="2" fill="${V('w')}"/>` + S('M-15-10L0 3L15-10', 'k', 2.6) + heart(0, 6, 0.4, 'p'),
  'chain-100': () => F('M-17-3H-5V10H-17Z', 'o') + S('M-13-3V-9H-6', 'w', 3) + F('M-4-1H14C18-1 18 8 14 8H-4Z', 'w') + [-1, 4, 9, 14].map((x) => F(`M${x - 2}-1L${x}-5L${x + 2}-1Z`, 'c') + F(`M${x - 2} 8L${x} 12L${x + 2} 8Z`, 'c')).join('') + S('M-1 3.500H12', 'k', 1.6),
  'link-3': () => C(-9, 4, 7, 'c', 3) + C(9, 4, 7, 'p', 3) + C(0, -7, 7, 'g', 3),
  'link-8': () => S('M0 0C-4-8-16-9-16 0C-16 9-4 8 0 0C4-8 16-9 16 0C16 9 4 8 0 0Z', 'c', 4.5) + T('8', 0, -12.5, 7, 'g', 2.6),
  'hold-10': () => O(0, -5, 11, 'p') + S('M0-5C3-9 8-6 6-1C3 4-7 3-7-5C-7-12 4-14 9-9', 'w', 2.4) + S('M0 6V17', 'w', 3.4),
  'clean-1': () => F('M0-16L13-11V0C13 8 7 13 0 16C-7 13-13 8-13 0V-11Z', 'c') + S('M-6 0L-2 5L7-6', 'k', 4),
  'clean-25': () => C(0, 0, 15, 'w', 3.6) + C(0, 0, 4, 'w', 3) + S('M-14 1H-4M4 1H14M0 4V14', 'w', 3) + G('translate(9 9)', O(0, 0, 8, 'k') + O(0, 0, 6.5, 'n') + S('M-3 0L-1 2.500L3-2', 'k', 2)),
  'clean-worlds': () => spark(-3, 2, 14, 'c') + spark(11, -9, 7, 'w') + spark(10, 11, 5, 'p'),
  flawless: () => G('rotate(45)', R(-2.5, -2, 5, 20, 'w', 2) + F('M-2.5-3V-14C-2.5-18 3-19 3-16L2.5-3Z', 'c') + S('M-2.5 4H2.500M-2.5 8H2.5', 'k', 1.4)) + spark(-9, -9, 5, 'p'),
  'kiss-1': () => F('M-17-1C-11-9-6-10-3-8C-1-7 1-7 3-8C6-10 11-9 17-1C11 11 5 12 0 12C-5 12-11 11-17-1Z', 'p') + S('M-15-1C-8 1-4-2 0 0C4-2 8 1 15-1', 'k', 2.4),
  'kiss-3': () => heart(-8, 4, 0.95, 'p') + heart(9, 6, 0.72, 'r') + heart(3, -10, 0.6, 'g'),
  'switch-100': () => S('M-12 15C-12 4 12 4 12-4', 'c', 4) + F('M12-16L18-3H6Z', 'c') + S('M12 15C12 4-12 4-12-4', 'p', 4) + F('M-12-16L-6-3H-18Z', 'p'),
  'row-3': () => S('M-5 16L8 8L-8 0L8-8L-3-15', 'c', 4) + T('3', 12, 10, 8, 'g', 2.6),
  'row-8': () => F('M0-17C9-17 13-10 11-3C9 3 5 4 4 8C3 13 9 12 12 15H-9C-3 12-5 8-5 4C-8 3-11 1-11-4C-13-11-8-17 0-17Z', 'n') + O(-4, -9, 2, 'k') + O(4, -9, 2, 'k') + S('M0-4V1L-2 4M0 1L2 4', 'p', 2),
  'swing-100': () => S('M-12-16V16M12-16V16', 'w', 2.6) + S('M0 16C-9 11-9 6 0 2C9-2 9-8 0-13', 'p', 4) + F('M0-18L6-11L-5-9Z', 'p'),
  'drift-600': () => S('M-16 12C-4 12 4 6 7-8M-16 4C-8 4-3 0-1-9', 'v', 3.6) + top(6, -10, 24, 'c', 0.62) + T('600', 6, 11, 8, 'g', 2),
  // speed
  'cam-1': () => camera(0, 1),
  'cam-beat': () => camera(-3, 4, 0.78) + S('M11 4V-12', 'g', 4) + F('M11-18L17-8H5Z', 'g'),
  'cam-side': () => top(-2, 4, 48, 'c', 1.1) + spark(11, -10, 8, 'w'),
  'cam-150': () => plate('150', 'w') + S('M-12-13H12', 'c', 2.6),
  'cam-200': () => plate('200', 'g') + S('M-16 14L16-14', 'r', 4),
  'cam-all': () => S('M-17 0C-9-12 9-12 17 0C9 12-9 12-17 0Z', 'w', 3) + O(0, 0, 6.5, 'c') + O(0, 0, 2.6, 'k') + S('M0-12V-17M-10-9L-13-14M10-9L13-14', 'p', 2.6),
  // slips
  'foe-mama-tsunami': () => F('M-17 12C-17-6-5-16 8-13C14-11 16-5 12-2C13-7 7-9 4-5C0 1 8 10 17 9V14H-17Z', 'c') + S('M-12 9C-11 1-6-6 0-9', 'w', 2),
  'foe-sidewinder': () => S('M0 15C-13 15-16 5-12-3C-8-11 6-13 11-5C15 3 8 11 1 9C-6 7-6-2 1-2', 'o', 5) + F('M0-5L7-2L0 2Z', 'r') + O(1.5, -2.6, 1, 'k'),
  'foe-timber': () => { let d = ''; for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12, q = k % 2 ? 11.5 : 17; d += `${k ? 'L' : 'M'}${f(q * Math.cos(a + (k % 2 ? 0.16 : 0)))} ${f(q * Math.sin(a + (k % 2 ? 0.16 : 0)))}`; } return F(d + 'Z', 'w') + O(0, 0, 7, 'k') + O(0, 0, 3.5, 'g'); },
  'foe-glitch': () => S('M-17-4H-9M17-4H9', 'w', 2.6) + R(-9, -9, 8, 18, 'c', 2) + R(2, -6, 7, 12, 'p', 2) + S('M-1-5H3M-1 3H3', 'c', 2.6) + R(-3, 10, 4, 4, 'p', 0) + R(5, -15, 3, 3, 'c', 0) + R(-13, 11, 3, 3, 'c', 0),
  'foe-halo': () => `<ellipse cx="0" cy="-11" rx="11" ry="4" fill="none" stroke="${V('g')}" stroke-width="3"/>` + F('M-2 15C-12 14-18 4-17-5C-13-1-11-1-9-1C-5-1-3 3-2 8Z', 'w') + F('M2 15C12 14 18 4 17-5C13-1 11-1 9-1C5-1 3 3 2 8Z', 'w'),
  'foe-lava-lamp-larry': () => F('M-5-12H5L9 8H-9Z', 'v') + O(-1, -4, 3.4, 'o') + O(2, 4, 4.2, 'r') + O(-3, 6.5, 2, 'g') + F('M-4-17H4L5-12H-5Z', 'w') + F('M-9 9H9L6 13L9 17H-9L-6 13Z', 'w'),
  'foe-the-degenerate': () => crown(0, -9, 0.72) + F('M-14 1H14L12 11C8 17 3 13 0 9C-3 13-8 17-12 11Z', 'p') + F('M-10 4L-3 6L-5 9L-10 8Z', 'k') + F('M10 4L3 6L5 9L10 8Z', 'k'),
  stake: () => G('rotate(-9)', doc('p') + T('D', 4, 9, 7, 'k', 2.6)),
  'duels-20': () => S('M-12 16L8-14M12 16L-8-14', 'w', 3) + F('M8-15L18-13L14-5L5-9Z', 'c') + F('M-8-15L-18-13L-14-5L-5-9Z', 'p') + T('20', 0, 12.5, 8.5, 'g', 2.1),
  countdown: () => C(0, 0, 15, 'v', 3) + S('M0-15A15 15 0 1 1-14.3 4.6', 'p', 4) + T('5', 0, 0, 14, 'w', 2.4),
  outright: () => F('M-15-11L-3 0L-15 11Z', 'v') + F('M-4-11L8 0L-4 11Z', 'p') + F('M7-13H11L17 0L11 13H7L12 0Z', 'c'),
  decider: () => F('M3-17L-11 3H-2L-5 17L11-4H2Z', 'g') + T('3', -12, -9, 8, 'w', 2.6),
  'min-stake': () => C(0, 0, 14, 'p', 5) + [0, 60, 120, 180, 240, 300].map((a) => S('M0-11.500V-16.5', 'w', 4.5, `transform="rotate(${a})" stroke-linecap="butt"`)).join('') + S('M0-6V1', 'g', 3.4) + F('M0 7L5.5 0H-5.5Z', 'g'),
  underdog: () => `<ellipse cx="0" cy="7" rx="9" ry="7.5" fill="${V('o')}"/>` + `<ellipse cx="-12" cy="-2" rx="4" ry="5" fill="${V('o')}"/><ellipse cx="12" cy="-2" rx="4" ry="5" fill="${V('o')}"/><ellipse cx="-5" cy="-10" rx="4" ry="5.5" fill="${V('o')}"/><ellipse cx="5" cy="-10" rx="4" ry="5.5" fill="${V('o')}"/>`,
  revenge: () => S('M-10 15V-4C-10-17 10-17 10-4V4', 'c', 4.6) + F('M10 14L17 2H3Z', 'c') + star(-1, 6, 5),
  untouched: () => F('M-11 2V-8A2.5 2.5 0 0 1-6-8V-12A2.5 2.5 0 0 1-1-12V-14A2.5 2.5 0 0 1 4-14V-11A2.5 2.5 0 0 1 9-10V4L12-1A2.8 2.8 0 0 1 17 2L9 15C7 17-6 17-9 13C-11 10-11 6-11 2Z', 'g') + S('M-6-8V0M-1-12V-1M4-13V0', 'k', 1.6),
  lose: () => F('M-16 10L2-9C10-8 15-3 16 4Z', 'o') + F('M-16 10L16 4V10L-14 15Z', 'r') + S('M-8-8Q-11-12-8-16M0-12Q-3-15 0-18', 'w', 2.4),
  'rematch-7': () => S('M-4 15C-14 12-17 0-10-12M4 15C14 12 17 0 10-12', 'n', 3) + [[-14, -4], [-15, 3], [-12, 9], [14, -4], [15, 3], [12, 9]].map(([x, y]) => F(`M${x} ${y}C${x + (x < 0 ? 5 : -5)} ${y - 1} ${x + (x < 0 ? 5 : -5)} ${y - 5} ${x + (x < 0 ? 3 : -3)} ${y - 6}C${x} ${y - 5} ${x} ${y - 2} ${x} ${y}Z`, 'n')).join('') + T('7', 0, -1, 13, 'g', 2.4),
  encore: () => note(1, 2, 1, 'p') + spark(-11, -10, 5, 'g'),
  // the garage
  'own-3': () => `<rect x="-13" y="-15" width="26" height="26" rx="4" fill="${V('c')}"/>` + T('P', 0, -2, 15, 'k', 2.8) + S('M-8 15H8', 'w', 3),
  'own-6': () => S('M-16 14V-4L0-15L16-4V14', 'w', 3) + car(0, 8, 0.68, 'p') + T('6', 0, -5, 7, 'g', 2.8),
  'own-12': () => plate('12', 'c') + S('M-12-13H12M-12 13H12', 'p', 2.6),
  'part-1': () => G('rotate(45)', F('M-3-3V13A3 3 0 0 0 3 13V-3C9-5 10-13 5-17V-9L0-7L-5-9V-17C-10-13-9-5-3-3Z', 'w') + O(0, 12, 1.5, 'k')) + O(-9, -7, 3.5, 'p'),
  'full-1': () => R(-11, -16, 22, 14, 'w', 2) + S('M-11-11H11M-11-7H11', 'k', 1.8) + F('M-4-2H4L5 9H-5Z', 'v') + C(0, 12, 4.5, 'c', 3),
  'full-3': () => [[-8, 6, 'c'], [8, 6, 'p'], [0, -8, 'g']].map(([x, y, c]) => { let d = ''; for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, q = k % 4 < 2 ? 9 : 6.6; d += `${k ? 'L' : 'M'}${f(x + q * Math.cos(a))} ${f(y + q * Math.sin(a))}`; } return F(d + 'Z', c) + O(x, y, 3, 'k'); }).join(''),
  'look-1': () => R(-9, -5, 13, 21, 'p', 2) + R(-6, -10, 7, 4, 'w', 1) + R(-4, -14, 3, 4, 'w', 0) + S('M4-12L9-14M4-10L11-9M4-8L9-5', 'c', 2.4) + S('M-5 2H0M-5 7H0', 'w', 2.4),
  'look-kit': () => S('M0-9C0-13 5-13 5-10C5-7 0-8 0-4L16 7H-16L0-4', 'w', 3) + F('M-9 8H9L11 16H-11Z', 'p'),
  'tune-1': () => S('M-14-9H14M-14 0H14M-14 9H14', 'v', 2.8) + O(-5, -9, 4.4, 'c') + O(6, 0, 4.4, 'p') + O(-8, 9, 4.4, 'g'),
  'spend-250': () => `<ellipse cx="0" cy="10" rx="16" ry="5.5" fill="${V('v')}"/><ellipse cx="0" cy="9" rx="12" ry="3.4" fill="${V('k')}"/>` + coin(-6, -1, 5.5) + coin(7, -5, 5.5) + coin(-1, -12, 5),
  'earn-1m': () => F('M-5-10H5L12 3C15 11 9 16 0 16C-9 16-15 11-12 3Z', 'g') + S('M-5-10L-8-16L-3-14L0-17L3-14L8-16L5-10Z', 'g', 2.2) + T('1M', 0, 5, 9.5, 'k', 2),
  sell: () => G('rotate(-35)', F('M-15-8H6L16 0L6 8H-15Z', 'n') + O(8, 0, 2.4, 'k')) + T('%', -3, 3, 8, 'k', 2.6),
  repair: () => G('rotate(-40)', R(-17, -6.5, 34, 13, 'o', 6) + R(-6, -6.5, 12, 13, 'g', 0) + O(-2.5, -2.5, 1.3, 'k') + O(2.5, -2.5, 1.3, 'k') + O(-2.5, 2.5, 1.3, 'k') + O(2.5, 2.5, 1.3, 'k')),
  classes: () => [['T', -10, 4, 'c'], ['M', 10, 4, 'p'], ['E', 0, -9, 'g']].map(([t, x, y, c]) => `<rect x="${x - 7}" y="${y - 7}" width="14" height="14" rx="3" fill="${V(c)}"/>` + T(t, x, y, 7.5, 'k', 2.6)).join(''),
  name: () => `<rect x="-17" y="-10" width="34" height="18" rx="4" fill="none" stroke="${V('p')}" stroke-width="2.8"/>` + T('YOU', 0, -1, 9.5, 'c', 2) + S('M-9 8V15M9 8V15', 'w', 2.4),
  'stock-3': () => car(0, 2, 0.9, 'w') + `<ellipse cx="0" cy="12" rx="17" ry="3.6" fill="none" stroke="${V('c')}" stroke-width="2.4"/>` + star(-9, -13, 3.6) + star(0, -15, 3.6) + star(9, -13, 3.6),
  // oddities
  zero: () => F('M-9-15H9V-7C9 0 5 4 0 4C-5 4-9 0-9-7Z', 'g') + S('M-9-12H-15C-15-5-12-3-9-3M9-12H15C15-5 12-3 9-3M0 4V11M-7 15H7', 'g', 2.8) + T('0', 0, -7, 9, 'k', 2.6),
  'wrong-way': () => O(0, 0, 16, 'r') + R(-11, -3.5, 22, 7, 'w', 1),
  'tail-first': () => T('R', 5, -1, 19, 'w', 2.2) + S('M-7-1H-15', 'p', 4) + F('M-19-1L-10-8V6Z', 'p') + S('M-12 14H12', 'c', 2.4),
  pinball: () => O(0, 2, 12, 'p') + O(0, 2, 8, 'w') + O(0, 2, 4, 'p') + O(12, -11, 5, 'w') + S('M-15-9L-11-6M-8-16L-6-12M-16 1H-13', 'g', 2.6),
  butter: () => G('rotate(-30)', link(-10, 0, 0, 'c', 7, 5)) + G('rotate(-30)', link(11, 3, 24, 'p', 7, 5)) + S('M-1-8L1-15M4-6L9-12M-3 8L-5 15', 'g', 2.6),
  wreck: () => G('rotate(-7)', car(0, 6, 0.95, 'c')) + S('M5-4L9 0L7 4', 'k', 2) + S('M11-5Q7-9 11-12Q15-15 11-18', 'w', 3) + S('M2-8Q-1-11 2-14', 'w', 2.6),
  brag: () => F('M-14-5H-6L9-14V12L-6 4H-14Z', 'c') + S('M-11 5L-9 14H-5L-6 5', 'w', 2.6) + S('M13-6Q16-1 13 5M16-11Q18-1 16 10', 'p', 2.6),
  sunday: () => C(3, -1, 9, 'o', 3.4) + S('M3-1A4 4 0 1 1 6 2', 'g', 2.6) + S('M-15 13H13C16 13 16 9 12 8', 'n', 4.6) + S('M-13 12C-15 5-13 2-12 0M-9 11C-10 5-8 2-6 0', 'n', 2.6) + O(-12, -1, 2, 'w') + O(-6, -1, 2, 'w'),
  park: () => O(0, -7, 8, 'g') + S('M-16-1H16', 'o', 2.4) + S('M-13 5H13M-13 9H13', 'w', 3) + S('M-9 10V16M9 10V16', 'w', 3),
  'brush-10': () => [0, 72, 144, 216, 288].map((a) => G(`rotate(${a})`, `<ellipse cx="0" cy="-9" rx="5.5" ry="7" fill="${V('p')}"/>`)).join('') + O(0, 0, 5, 'g'),
  all: () => crown(0, -8, 0.82) + T('100%', 0, 11, 11, 'w', 1.9),
};

// ---- the frames: one shape a tier (a symbol each, shared), and one for a hidden one's lock
const poly = (n, r, a0, r2 = r) => { let d = ''; for (let k = 0; k < n; k++) { const a = a0 + k * 2 * Math.PI / n, q = k % 2 ? r2 : r; d += `${k ? 'L' : 'M'}${f(32 + q * Math.cos(a))} ${f(32 + q * Math.sin(a))}`; } return d + 'Z'; };
const OCT = poly(8, 27.5, Math.PI / 8), HEX = poly(6, 28.5, -Math.PI / 2), SEAL = poly(28, 30.5, -Math.PI / 2, 27), FIRE = poly(22, 32, -Math.PI / 2, 25.5);
const FRAMES = {
  1: `<path d="${OCT}" fill="var(--apanel)" stroke="var(--a1)" stroke-width="3.6" stroke-linejoin="round"/><path d="${poly(8, 23.4, Math.PI / 8)}" fill="none" stroke="var(--a1b)" stroke-width="1"/>`,
  2: `<path d="${HEX}" fill="var(--apanel)" stroke="var(--a2)" stroke-width="4" stroke-linejoin="round"/><path d="${poly(6, 23.6, -Math.PI / 2)}" fill="none" stroke="var(--a2b)" stroke-width="1.2"/>`,
  3: `<path d="${SEAL}" fill="var(--a3)"/><circle cx="32" cy="32" r="24.5" fill="var(--apanel)" stroke="var(--a3b)" stroke-width="1.6"/>`,
  4: `<path d="${FIRE}" fill="var(--a4)"/><circle cx="32" cy="32" r="23.5" fill="var(--apanel)" stroke="var(--a4b)" stroke-width="2.4"/>`,
};
const LOCK = '<path d="M-7-2V-7C-7-16 7-16 7-7V-2" fill="none" stroke="var(--aw)" stroke-width="3.6"/><rect x="-11" y="-2" width="22" height="17" rx="3" fill="var(--aw)"/><circle cx="0" cy="5" r="2.6" fill="var(--ak)"/><path d="M0 6V10.5" stroke="var(--ak)" stroke-width="2.6"/>';
let made = false;
function defs() {
  if (made || typeof document === 'undefined') return; made = true;
  document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <linearGradient id="aiB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd9b0"/><stop offset="0.5" stop-color="#d98a4e"/><stop offset="1" stop-color="#8a4a2a"/></linearGradient>
    <linearGradient id="aiS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="0.45" stop-color="#bff0ff"/><stop offset="1" stop-color="#7a86c9"/></linearGradient>
    <linearGradient id="aiG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset="0.55" stop-color="#ffb347"/><stop offset="1" stop-color="#e0762a"/></linearGradient>
    <linearGradient id="aiD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset="0.4" stop-color="#ff7a3c"/><stop offset="1" stop-color="#ff3fa4"/></linearGradient>
    <linearGradient id="aiN" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#36f2ff"/><stop offset="1" stop-color="#ff3fa4"/></linearGradient>
    <linearGradient id="aiP" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f1458"/><stop offset="1" stop-color="#0f0724"/></linearGradient>
    ${Object.entries(FRAMES).map(([k, s]) => `<symbol id="aif${k}" viewBox="0 0 64 64" overflow="visible">${s}</symbol>`).join('')}
  </defs></svg>`);
}
// its drawing alone, no frame (the filters)
export function bare(a, size = 24) { defs(); return `<svg class="ai" viewBox="13 13 38 38" width="${size}" height="${size}" overflow="visible" aria-hidden="true"><g transform="translate(32 32)">${GLYPH[a.id]()}</g></svg>`; }
export const has = (id) => !!GLYPH[id];
export const ids = () => Object.keys(GLYPH);
export const glyph = (id) => GLYPH[id]();
// an icon: a (from list.js), size in px; off: not earned yet; hid: a hidden one not earned (the lock)
export function icon(a, size = 48, { off = false, hid = false, cls = '' } = {}) {
  defs();
  return `<svg class="ai t${a.tier} ${off ? 'off' : ''} ${cls}" viewBox="0 0 64 64" width="${size}" height="${size}" overflow="visible" aria-hidden="true"><use href="#aif${a.tier}"/><g transform="translate(32 32) scale(${a.tier > 2 ? 1.02 : 1.1})">${hid ? LOCK : GLYPH[a.id]()}</g></svg>`;
}
