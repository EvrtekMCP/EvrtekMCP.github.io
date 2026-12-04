// DEGEN DRIFT: photo textures (12-01; Evrtek allows free CC0 photo textures; Dirigent downloads them, a list is with
// him). One loader for every region. A SET is three tileable 1K pictures of one material in art/tex:
//   <name>-diff.webp  its colour (sRGB)      <name>-nor.webp  its normals (OpenGL: green up)      <name>-rough.webp  its roughness
//   photoSet(name, { tier }) -> { name, diff, nor, rough, ready, on, mean, loaded }
// diff, nor and rough are THREE.Textures from the first moment: flat 1x1 placeholders (mid grey, a flat normal, mid
// rough) that a material can hold at once. When the pictures arrive they are put INTO those same textures, so nothing
// holding them needs telling; `ready` resolves true then (false if the set is not there, or not all of what the tier
// asks arrived), `on.value` goes from 0 to 1 (a uniform a shader can mix its own procedural material against), and
// `mean` is the picture's mean colour in linear light (so a shader can use the photo as detail on its own colour).
// What is fetched: only the sets a course's materials ask for, once each (kept for the session), and only files
// that exist: js/scenery/phototex-list.js says which, written by `node tools/phototex.mjs` from what is in art/tex.
// A file that is not there is never asked for (a 404 would break the console-silent checks), so with no files the
// game is exactly the game without this module. By tier: LOW none (nothing fetched, the placeholders stay), MEDIUM
// diff and nor drawn down to 512 px, HIGH and ULTRA all three at their own size (1024 at the most).
// Mipmapped, anisotropy 8, repeating. Every request carries the version stamp.
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import { VERSION } from '../config.js?v=1.2.8';
import { PHOTO_FILES } from './phototex-list.js?v=1.2.8';

// the sets asked for so far (the city's; a region adds its own names: the list file is what makes one loadable)
export const PHOTO_NAMES = ['red_brick_03', 'medieval_blocks_03', 'factory_wall', 'beige_wall_001', 'concrete_wall_003', 'concrete_layers_02', 'corrugated_iron', 'asphalt_02',
  'rock_face_03', 'rock_boulder_dry', 'cliff_side', 'aerial_rocks_02', 'forest_ground_04', 'forest_leaves_02', 'gravel_floor_02', 'snow_02', 'pine_bark']; // (the second line: the mountain's, alpineart.js and alpinetree.js)
const FLAT = { diff: [128, 128, 128], nor: [128, 128, 255], rough: [160, 160, 160] };
const cache = new Map();

function flat(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'), v = FLAT[kind]; g.fillStyle = `rgb(${v[0]},${v[1]},${v[2]})`; g.fillRect(0, 0, 1, 1);
  const t = new THREE.Texture(c); if (kind === 'diff') t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true;
  return t;
}
// one picture into its texture, drawn to `size` at the most; resolves whether it arrived
async function load(set, kind, size) {
  try {
    const img = new Image(); img.decoding = 'async'; img.src = `art/tex/${set.name}-${kind}.webp?v=${VERSION}`; await img.decode();
    const s = Math.min(size, img.naturalWidth, img.naturalHeight), c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d'); g.drawImage(img, 0, 0, s, s);
    if (kind === 'diff') { // its mean colour, in linear light
      const m = document.createElement('canvas'); m.width = m.height = 8; const q = m.getContext('2d', { willReadFrequently: true }); q.drawImage(c, 0, 0, 8, 8);
      const d = q.getImageData(0, 0, 8, 8).data, a = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) a[k] += Math.pow(d[i + k] / 255, 2.2);
      set.mean.value.set(Math.max(0.02, a[0] / 64), Math.max(0.02, a[1] / 64), Math.max(0.02, a[2] / 64));
    }
    const t = set[kind]; t.dispose(); // (the 1x1's storage cannot grow: let it go, the next draw makes it anew at this size)
    t.image = c; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true;
    return true;
  } catch (e) { return false; }
}
export function photoSet(name, { tier = 2 } = {}) {
  const want = tier <= 0 ? [] : tier === 1 ? ['diff', 'nor'] : ['diff', 'nor', 'rough'], size = tier === 1 ? 512 : 1024, key = name + '|' + size + '|' + want.length;
  if (cache.has(key)) return cache.get(key);
  const have = PHOTO_FILES[name] || [], maps = want.filter((k) => have.includes(k));
  const set = { name, diff: flat('diff'), nor: flat('nor'), rough: flat('rough'), on: { value: 0 }, mean: { value: new THREE.Vector3(0.22, 0.22, 0.22) }, loaded: false, maps, ready: null };
  // a set is "there" when its colour is; normals and roughness that are missing keep their flat placeholders
  set.ready = !maps.includes('diff') ? Promise.resolve(false) : Promise.all(maps.map((k) => load(set, k, size))).then((r) => { set.loaded = r[maps.indexOf('diff')]; set.on.value = set.loaded ? 1 : 0; return set.loaded; });
  cache.set(key, set);
  return set;
}
// what is held (for a readout or a test): [{ name, loaded, maps, px }]
export function photoHeld() { return [...cache.values()].map((s) => ({ name: s.name, loaded: s.loaded, maps: s.maps, px: s.diff.image ? s.diff.image.width : 0 })); }
