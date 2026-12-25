
export const SLOT_COUNT = 3;
export const META = 'driftline.slots';
let active = null;
const listeners = [];
export const activeSlot = () => active;
export function setActive(n) { active = Number.isInteger(n) && n >= 1 && n <= SLOT_COUNT ? n : null; for (const f of listeners) f(active); return active; }
export const onSlot = (f) => { listeners.push(f); };
export const slotKey = (name, n = active) => (n ? `driftline.s${n}.${name}` : null);
export function slotKeys(ls, n) {
const pre = `driftline.s${n}.`, out = [];
try { for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (k && k.startsWith(pre)) out.push(k); } } catch (e) { }
return out;
}
export const LEGACY = { progress: 'driftline.progress', old: ['driftline.progress.v2', 'driftline.progress.v1'], duels: 'driftline.duels.v1', tips: 'driftline.tips.v2', ghost: 'driftline.ghost.v1.' };

