// DEGEN DRIFT: three save slots (Evrtek 11-28, MCP projects/driftline.md ruling 43: "The player should be able to have a
// few runs going at the same time"). Each slot is its own career, kept under its own keys in this browser:
//   driftline.s<n>.progress       the career (js/garage.js: level, XP, stars, credits, cars, parts, setups, last played)
//   driftline.s<n>.duels          its duel record (js/duel/duelui.js)
//   driftline.s<n>.tips           the tips it has seen (js/tips.js)
//   driftline.s<n>.ghost.<course> its best run's ghost on each course (js/ghost.js)
// Everything else stays shared by the three: the settings (sound, controls, quality, the colour-safe zones), the tuning
// panel's numbers, the full-screen hint. One slot is active at a time (none on the start menu); every career store reads
// and writes the active slot's keys, and with none active reads nothing and keeps nothing.
// Pure JS, no DOM: the game, the Node tools and the tests share it.
export const SLOT_COUNT = 3;
export const META = 'driftline.slots';  // { v: 1 } once the single save from before the slots has been moved to slot 1
let active = null;
const listeners = [];
export const activeSlot = () => active;
export function setActive(n) { active = Number.isInteger(n) && n >= 1 && n <= SLOT_COUNT ? n : null; for (const f of listeners) f(active); return active; }
export const onSlot = (f) => { listeners.push(f); };
// the active (or a given) slot's key for one of its stores; null with no slot
export const slotKey = (name, n = active) => (n ? `driftline.s${n}.${name}` : null);
// the keys a slot owns (to move or delete them), from a localStorage-like store
export function slotKeys(ls, n) {
  const pre = `driftline.s${n}.`, out = [];
  try { for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (k && k.startsWith(pre)) out.push(k); } } catch (e) { /* none */ }
  return out;
}
// the single career's keys from before the slots (save v5 and older)
export const LEGACY = { progress: 'driftline.progress', old: ['driftline.progress.v2', 'driftline.progress.v1'], duels: 'driftline.duels.v1', tips: 'driftline.tips.v2', ghost: 'driftline.ghost.v1.' };
