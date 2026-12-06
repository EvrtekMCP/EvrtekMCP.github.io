// DEGEN DRIFT: where the port meets the water (12-01, ruling 54: the harbour).
//   shore   The land is a coarse height field (a cell is about ten metres): it cannot stand a wall, it can only ramp.
//           So the quay's edge is its own mesh: a fine apron of deck laid over the land's last cell or two, following
//           the plan's quay line exactly (its outer vertices are pulled onto the line), and under its edge a wall down
//           into the water (or to the dry dock's floor). Light is baked into it every three metres, so the lamps'
//           pools on a quay are finer than the land's. Returns the edge as points, for what stands along it.
//   sea     the water itself (harbourart.js seaMaterial) and, on high and up, its mirror: before the picture the port
//           is drawn once more from under the water's plane (planar.js) and the sea reads it.
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import { Planar } from '../planar.js?v=1.2.8';
import { QSTATE } from '../quality.js?v=1.2.8';
import * as ART from './harbourart.js?v=1.2.8';

export function shore(ctx, P, { reach = ctx.tier >= 2 ? 230 : 150, g = 3 } = {}) {
  const B = ctx.bbox, cell = Math.max(P.cell, ctx.terrainBox.cell), C = g * 8, y = P.deck + 0.05, L = [0, 0, 0];
  const bandOf = (k) => (k === 3 ? P.mPit : P.pass ? 4 : 1.5) + 1.45 * cell + 1;
  const X0 = Math.floor((B.minX - reach) / C) * C, Z0 = Math.floor((B.minZ - reach) / C) * C, NX = Math.ceil((B.maxX + reach - X0) / C), NZ = Math.ceil((B.maxZ + reach - Z0) / C);
  // a coarse look first: only the cells the quay line can pass through are worked fine
  const cd = new Float32Array((NX + 1) * (NZ + 1));
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) cd[j * (NX + 1) + i] = P.sdf(X0 + i * C, Z0 + j * C);
  const V = new Map(), pos = [], col = [], uv = [], idx = [], edge = [], maxBand = bandOf(3) + C * 0.75;
  const vert = (i, j) => { // a fine vertex: its distance in, its kind, and (when it lies outside) where the quay line is
    const key = i * 100003 + j; let v = V.get(key); if (v) return v;
    const x = X0 + i * g, z = Z0 + j * g, d = P.sdf(x, z), k = P.k; v = { x, z, d, k, id: -1, out: d < 0, gx: 0, gz: 0 };
    if (v.out) { let gx = P.sdf(x + 1, z) - P.sdf(x - 1, z), gz = P.sdf(x, z + 1) - P.sdf(x, z - 1); const gl = Math.hypot(gx, gz) || 1; gx /= gl; gz /= gl; v.gx = gx; v.gz = gz; v.x = x - d * gx; v.z = z - d * gz; v.d = 0; P.sdf(v.x, v.z); v.k = P.k === 2 ? k : P.k; }
    V.set(key, v); return v;
  };
  const put = (v) => { if (v.id >= 0) return v.id; ctx.light(v.x, y, v.z, 0, 1, 0, L); v.id = pos.length / 3; pos.push(v.x, y, v.z); col.push(L[0], L[1], L[2]); uv.push(v.d, v.k === 1 ? 1 : 0); return v.id; };
  for (let cj = 0; cj < NZ; cj++) for (let ci = 0; ci < NX; ci++) {
    const a = cd[cj * (NX + 1) + ci], b = cd[cj * (NX + 1) + ci + 1], c = cd[(cj + 1) * (NX + 1) + ci], d = cd[(cj + 1) * (NX + 1) + ci + 1];
    if (Math.min(Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d)) > maxBand && Math.sign(a) === Math.sign(b) && Math.sign(a) === Math.sign(c) && Math.sign(a) === Math.sign(d)) continue;
    for (let j = cj * 8; j < cj * 8 + 8; j++) for (let i = ci * 8; i < ci * 8 + 8; i++) {
      const q = [vert(i, j), vert(i + 1, j), vert(i + 1, j + 1), vert(i, j + 1)], nOut = q.filter((v) => v.out).length;
      if (nOut === 4) continue;
      const kin = q.find((v) => !v.out).k; if (kin === 2) continue; // a bank of rock has no apron: the land slopes into the water itself
      if (Math.min(q[0].d, q[1].d, q[2].d, q[3].d) > bandOf(kin)) continue;
      const mx = X0 + (i + 0.5) * g, mz = Z0 + (j + 0.5) * g; if (ctx.edge(mx, mz) < 0.2 || (P.clip && !P.clip(mx, mz))) continue; // never over the road
      const id = q.map(put); idx.push(id[0], id[2], id[1], id[0], id[3], id[2]);
      for (let e = 0; e < 4; e++) { const p = q[e], r = q[(e + 1) % 4]; if (p.out && r.out) edge.push([p, r, kin]); }
    }
  }
  // the wall under the edge: the cope, the tide's band, and down under the water (or to the dock's floor)
  const pts = [];
  for (const [p, r, kin] of edge) {
    const nx = -(p.gx + r.gx) / 2, nz = -(p.gz + r.gz) / 2, nl = Math.hypot(nx, nz) || 1, ox = nx / nl, oz = nz / nl, bot = kin === 3 ? P.pitFloor - 0.3 : P.sea - 2.6, rows = [y, P.sea + 0.5, bot], base = pos.length / 3;
    for (const v of [p, r]) for (let k = 0; k < 3; k++) { ctx.light(v.x + ox * 0.3, rows[k], v.z + oz * 0.3, ox, 0.15, oz, L); const dk = k === 2 && kin !== 3 ? 0.5 : 1; pos.push(v.x, rows[k], v.z); col.push(L[0] * dk, L[1] * dk, L[2] * dk); uv.push(0, kin === 1 ? 1 : 0); }
    idx.push(base, base + 3, base + 1, base + 1, base + 3, base + 4, base + 1, base + 4, base + 2, base + 2, base + 4, base + 5);
    const len = Math.hypot(r.x - p.x, r.z - p.z); if (len > 0.5) pts.push([(p.x + r.x) / 2, (p.z + r.z) / 2, ox, oz, kin, len]);
  }
  if (!idx.length) return { mesh: null, edge: pts };
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  const mat = ART.deckMaterial(ctx, P.Z, { deck: P.deck, sea: P.sea, edge: true }); mat.side = THREE.DoubleSide;
  const mesh = new THREE.Mesh(geo, mat); mesh.name = 'hbr-quay'; mesh.userData.mirror = 2; ctx.root.add(mesh); ctx.noReflect.push(mesh);
  return { mesh, edge: pts };
}

// the dry dock's floor: a slab over the pit's bed, lit by the dock's own lamps
export function dockFloor(ctx, P) {
  const [x0, z0, x1, z1] = P.pit, y = P.pitFloor, pos = [], col = [], uv = [], idx = [], L = [0, 0, 0], nx = Math.ceil((x1 - x0) / 5), nz = Math.ceil((Math.min(z1, 440) - z0) / 5), Z1 = Math.min(z1, 440);
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + (x1 - x0) * i / nx, z = z0 + (Z1 - z0) * j / nz; ctx.lampsAt(x, y + 6, z, 0, 1, 0, L); pos.push(x, y, z); col.push(0.05 + L[0] * 0.7, 0.05 + L[1] * 0.7, 0.07 + L[2] * 0.7); uv.push(30, 0); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, ART.deckMaterial(ctx, P.Z, { deck: y, sea: -99, edge: true })); mesh.name = 'hbr-dock-floor'; mesh.userData.mirror = 0; ctx.root.add(mesh); ctx.noReflect.push(mesh);
  return mesh;
}

// the sea: one sheet at the water's level; on high and up it reads the port's mirror
export function sea(ctx, P) {
  const mirror = ctx.tier >= 2, U = mirror ? { tRefl: { value: null }, uReflM: { value: new THREE.Matrix4() }, uRefl: { value: new THREE.Vector2(0, 0) } } : null;
  if (mirror) { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; U.tRefl.value = t; ctx.disposables.push(t); }
  const geo = new THREE.PlaneGeometry(9000, 9000, 1, 1); geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, ART.seaMaterial(ctx, P.Z, { level: P.sea, mirror: U, dry: P.dry })); mesh.position.set(ctx.bbox.cx, P.sea, ctx.bbox.cz); mesh.name = 'water'; mesh.userData.mirror = 0; ctx.root.add(mesh);
  if (mirror) {
    const planar = new Planar(); let on = false; ctx.disposables.push(planar);
    // before the picture (world.js runs ctx.pre): the port from under the water, at a share of the picture's size (the
    // ripples smear it anyway), its far lights and thin things sized for those pixels
    (ctx.pre ||= []).push((renderer, scene, camera, px) => {
      on = false; if (QSTATE.tier < 2 || !mesh.visible || camera.position.y < P.sea + 0.3) return;
      const gm = ctx.root.userData.glowMat.uniforms.scale, gs = gm.value, scale = QSTATE.ultra ? 0.85 : 1, upx = ctx.uPx.value;
      ctx.uPx.value = px / scale; gm.value = gs * scale;
      U.tRefl.value = planar.render(renderer, scene, camera, ctx.root, { y: P.sea, level: 2, scale, twins: false });
      U.uReflM.value.copy(planar.matrix); gm.value = gs; ctx.uPx.value = upx; on = true;
    });
    mesh.onBeforeRender = (r, s, cam) => { U.uRefl.value.x = on && cam === ctx.mainCam ? 1 : 0; };
  }
  return mesh;
}
