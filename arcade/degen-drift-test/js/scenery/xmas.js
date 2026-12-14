// 12-10 (Evrtek): "christmas trees with twinkly lights to the scenery just outside the race boundaries". A pine in
// three tiers with a gold star, stood a few metres past the walls all the way round every course, each wound with a
// spiral of coloured bulbs (the world's glows: about half of them twinkle, each at its own rate, the rest stay lit).
// On while UI_FLAGS.xmasTrees is 1 (config.js); 0 takes them off. Called after the region's dressing (world.js), so it
// keeps clear of what the region placed, and before the glows are drawn.
import * as THREE from '../../vendor/three/three.module.min.js?v=1.3.2-garage1';
import * as D from './detail.js?v=1.3.2-garage1';
import { merge } from './props.js?v=1.3.2-garage1';

const col = new THREE.Color();
function part(g, hex, { y = 0, emit = 0 } = {}) {
  g.translate(0, y, 0);
  const n = g.index ? g.toNonIndexed() : g, cnt = n.attributes.position.count; col.set(hex);
  const c = new Float32Array(cnt * 3), e = new Float32Array(cnt).fill(emit);
  for (let i = 0; i < cnt; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
  n.setAttribute('color', new THREE.BufferAttribute(c, 3)); n.setAttribute('emit', new THREE.BufferAttribute(e, 1));
  if (n.attributes.uv) n.deleteAttribute('uv');
  return n;
}
// the tree, 6.4 m to the star's tip, base at the origin
const TIERS = [[2.1, 2.6, 0.9], [1.65, 2.3, 2.3], [1.15, 2.0, 3.6]]; // [radius, height, base y]
export function xmasTree() {
  const parts = [part(new THREE.CylinderGeometry(0.22, 0.28, 1.1, 7), '#4a2e1c', { y: 0.55 })];
  TIERS.forEach(([r, h, y], k) => parts.push(part(new THREE.ConeGeometry(r, h, 9), ['#24703f', '#2a8048', '#329052'][k], { y: y + h / 2 })));
  const star = new THREE.OctahedronGeometry(0.32, 0); star.scale(1, 1.25, 0.45);
  parts.push(part(star, '#ffd24a', { y: 5.95, emit: 1 }));
  return merge(parts);
}
const BULBS = [[1.0, 0.12, 0.1], [0.1, 0.85, 0.25], [1.0, 0.72, 0.15], [0.2, 0.45, 1.0], [0.95, 0.3, 0.85]];

export function xmasTrees(ctx) {
  const T = ctx.track, n = T.n, R = D.rng(D.idSeed((ctx.course.id || 'course') + '-xmas')), free = D.occupancy(ctx);
  const sea = (ctx.course.seaLevel ?? -1.6) + 0.4, items = [], every = ctx.lite ? 70 : 46;
  let side = 1;
  for (let s = 30; s < T.length - 20; s += every * (0.8 + R() * 0.4)) {
    side = -side; const i = Math.floor(s / T.step) % n;
    if (T.kind[i] === 2 || T.kind[i] === 3) continue; // no trees in tunnels or off bridges
    for (const off of [4.2, 6.5, 9]) {
      const p = T.point(s, side * (T.half[i] + off)), x = p[0], z = p[2];
      if (!ctx.clear(x, z, 2.2, 1.2) || !free(x, z, 2.3)) continue;
      const g = ctx.ground(x, z, 2);
      if (g < sea || Math.abs(g - T.y[i]) > 3.5) continue; // not in the water, not hung over a drop or buried in a bank
      const sc = 0.85 + R() * 0.35; items.push([x, z, R() * Math.PI * 2, sc, null]); free.take(x, z, 2.3 * sc);
      // the bulbs: a spiral round each tier, just off its surface
      let k = 0;
      for (const [r, h, y0] of TIERS) for (let t = 0.08; t < 0.95; t += 0.04) {
        const a = t * Math.PI * 9 + (k & 1) * Math.PI + R() * 0.3, rr = r * (1 - t) + 0.1;
        const c = BULBS[(k++) % BULBS.length], tw = R() < 0.55 ? 0.6 + R() * 1.6 : 0;
        ctx.glow(x + Math.cos(a) * rr * sc, g + (y0 + h * t) * sc, z + Math.sin(a) * rr * sc, c, 0.95, tw);
      }
      ctx.glow(x, g + 5.95 * sc, z, [1.0, 0.8, 0.3], 2.2, 0); // the star's own light
      break;
    }
  }
  if (items.length) D.place(ctx, 'xmas-trees', xmasTree(), items, { aoH: 2.5, lamp: 0.3 });
  return items.length;
}
