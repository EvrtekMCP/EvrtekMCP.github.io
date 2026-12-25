
const here = typeof location !== 'undefined' && location.pathname ? location.pathname : '';
export const PREFIX = /\/degen-drift-test(\/|$)/.test(here) ? 'ddtest:' : '';
const OURS = 'driftline.';
const ls = () => globalThis.localStorage;
export function makeStore(pre) {
if (!pre) return { getItem: (k) => ls().getItem(k), setItem: (k, v) => ls().setItem(k, v), removeItem: (k) => ls().removeItem(k), key: (i) => ls().key(i), get length() { return ls().length; } };
const mine = () => { const out = []; for (let i = 0; i < ls().length; i++) { const k = ls().key(i); if (k && k.startsWith(pre)) out.push(k.slice(pre.length)); } return out; };
return { getItem: (k) => ls().getItem(pre + k), setItem: (k, v) => ls().setItem(pre + k, v), removeItem: (k) => ls().removeItem(pre + k), key: (i) => mine()[i] ?? null, get length() { return mine().length; } };
}
export function copyOnce(pre) {
const done = pre + 'copied';
if (ls().getItem(done)) return false;
const keys = []; for (let i = 0; i < ls().length; i++) { const k = ls().key(i); if (k && k.startsWith(OURS)) keys.push(k); }
for (const k of keys) if (ls().getItem(pre + k) === null) ls().setItem(pre + k, ls().getItem(k));
ls().setItem(done, '1');
return true;
}
export const ERA = '13';
export function wipeOld(pre, era = ERA) {
const mark = pre + OURS + 'era';
if (ls().getItem(mark) === era) return 0;
const old = []; for (let i = 0; i < ls().length; i++) { const k = ls().key(i); if (k && k.startsWith(pre + OURS)) old.push(k); }
for (const k of old) ls().removeItem(k);
if (pre) ls().removeItem(pre + 'copied');
ls().setItem(mark, era);
return old.length;
}
try {
const bench = /^(127\.0\.0\.1|localhost)$/.test(location.hostname) && !/[?&]wipe=1/.test(location.search);
if (location.protocol !== 'file:' && !bench) wipeOld(PREFIX);
} catch (e) { }
export const STORE = makeStore(PREFIX);
export function canSave() { try { const k = 'driftline.probe'; STORE.setItem(k, '1'); STORE.removeItem(k); return true; } catch (e) { return false; } }

