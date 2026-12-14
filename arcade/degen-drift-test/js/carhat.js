// 12-10 (Evrtek): "put a santa hat ... on all the cars", the look of a car topper in a car-soccer game: one big,
// chunky, glossy hat sat on the middle of the roof, its tip flopped over to one side with a pompom on the end.
// Every car built by CarMesh (yours, the pick line, the duel foe) wears it while UI_FLAGS.santaHat is 1; 0 takes it off.
// Its own materials (no userData.key), so the reflection switch (carmesh.js setReflect) leaves it alone.
import * as THREE from '../vendor/three/three.module.min.js?v=1.3.2-garage1';
import * as TX from './textures.js?v=1.3.2-garage1';

let mats = null;
const matsOf = () => mats || (mats = {
  red: new THREE.MeshMatcapMaterial({ matcap: TX.matcap('paint', '#d3172e') }),
  fur: new THREE.MeshMatcapMaterial({ matcap: TX.matcap('paint', '#f3efe9') }),
});

// the crown: rings swept along a spine that rises from the brim, then bends back and droops; r(t) narrows to the tip
function crown(R, H) {
  const N = 28, M = 20, pos = [], idx = [];
  const spine = (t) => {
    const up = Math.sin(Math.min(t, 0.72) / 0.72 * Math.PI / 2) * H; // rises, then holds
    const back = Math.pow(t, 2.2) * H * 0.4;                           // leans back a little
    const flop = Math.pow(t, 2) * H * 0.95;                            // and flops over to one side (it reads from behind)
    const droop = t > 0.6 ? Math.pow((t - 0.6) / 0.4, 2) * H * 0.42 : 0; // the floppy end hangs down
    return new THREE.Vector3(flop, up - droop, -back);
  };
  const rad = (t) => R * Math.pow(1 - t, 0.85) * (1 + 0.06 * Math.sin(t * 9)) + 0.018;
  let prevN = new THREE.Vector3(1, 0, 0);
  for (let i = 0; i <= N; i++) {
    const t = i / N, p = spine(t), T = spine(Math.min(1, t + 0.01)).sub(spine(Math.max(0, t - 0.01))).normalize();
    const B = new THREE.Vector3().crossVectors(T, prevN).normalize(), Nn = new THREE.Vector3().crossVectors(B, T).normalize(); prevN = Nn;
    const r = rad(t);
    for (let j = 0; j <= M; j++) { const a = j / M * Math.PI * 2; pos.push(p.x + (Nn.x * Math.cos(a) + B.x * Math.sin(a)) * r, p.y + (Nn.y * Math.cos(a) + B.y * Math.sin(a)) * r, p.z + (Nn.z * Math.cos(a) + B.z * Math.sin(a)) * r); }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return { geo: g, tip: spine(1), tipR: rad(1) };
}

// the hat for a car of shape S (carbodies.js shapeOf), placed on its roof; returns a Group (added to the leaning body)
export function santaHat(S) {
  const C = S.B.cabin, z = (C.roofF + C.roofR) / 2 + 0.05, y = S.topAt(z, 0), R = Math.min(0.3, (C.roofW || 0.5) * 0.58), H = R * 2.1, M = matsOf();
  const hat = new THREE.Group(); hat.name = 'santa hat';
  const c = crown(R * 0.96, H);
  const top = new THREE.Mesh(c.geo, M.red); top.position.y = 0.06; hat.add(top);
  const brim = new THREE.Mesh(new THREE.TorusGeometry(R, R * 0.3, 14, 36), M.fur); brim.rotation.x = Math.PI / 2; brim.scale.z = 0.85; brim.position.y = R * 0.18; hat.add(brim);
  const pom = new THREE.Mesh(new THREE.IcosahedronGeometry(R * 0.36, 2), M.fur); pom.position.copy(c.tip).add(new THREE.Vector3(0, 0.06 - R * 0.12, 0)); hat.add(pom);
  hat.position.set(0, y - 0.015, z); hat.rotation.x = -0.06; // sat on the roof's curve, leaning back a touch with it
  return hat;
}
