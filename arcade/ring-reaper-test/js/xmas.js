// RING REAPER 0.8.2, Christmas (Evrtek 12-10): the Wake's two engine tails burn red (port, the left) and green (starboard,
// the right), like a ship's running lights, and a small Santa hat sits on the hull behind the visor. On by itself from
// 1 December to 6 January; ?xmas=off (or #xmas-off) turns it off, ?xmas=on shows it any day. GREED keeps its amber.
import * as THREE from '../vendor/three/three.module.min.js?v=0.8.2';
import { param } from './params.js?v=0.8.2';

const p = param('xmas');
const d = new Date(), season = d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6);
export const XMAS = p === 'off' || p === '0' ? false : p === 'on' || p === '1' || p === '' ? true : season;

const RED = 0xff2e3c, GREEN = 0x2eff6a;
// an engine's colour by which side of the ship its nozzle sits (x < 0 is the left on screen); a lone centre engine is red
export const tailHex = (x) => (x > 0.01 ? GREEN : RED);
export const tailRGB = (x) => { const c = new THREE.Color(tailHex(x)); return [c.r, c.g, c.b]; };

// the hat, in the Wake's model units: a red felt cone whose tip flops back and to one side, a white fur brim, a pom-pom.
// Lambert with a little self-light so it still reads as red and white against black space.
export function santaHat() {
  const red = new THREE.MeshLambertMaterial({ color: 0xd8232f, emissive: 0x5a0a10 });
  const white = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x6a6a6a });
  const hat = new THREE.Group();
  const brim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.065, 10, 24), white);
  brim.rotation.x = Math.PI / 2; hat.add(brim);
  // the cone in two pieces, so the top half can flop over
  const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.21, 0.26, 18), red);
  lower.position.y = 0.13; hat.add(lower);
  const flop = new THREE.Group(); flop.position.y = 0.26; flop.rotation.set(0.95, 0, -0.35); hat.add(flop);
  const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.12, 0.3, 16), red);
  upper.position.y = 0.15; flop.add(upper);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), white);
  pom.position.y = 0.31; flop.add(pom);
  return hat;
}
