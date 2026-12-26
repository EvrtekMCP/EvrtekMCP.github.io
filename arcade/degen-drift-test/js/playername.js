
import { ANY, WORD, rot13 } from './data/blocked-names.js?v=1.4.2-smooth1';
export const NAME_MAX = 12;
export const MSG = {
chars: 'Letters and numbers only, up to 12.',
long: 'Letters and numbers only, up to 12.',
spaces: 'One space between words.',
blocked: 'Pick another name.',
empty: 'Type a name, or Skip.',
};
const tidy = (raw) => String(raw ?? '').replace(/[‘’ʼ′]/g, "'").replace(/[‐‑]/g, '-');
const LEET = { 0: 'O', 1: 'I', 3: 'E', 4: 'A', 5: 'S', 7: 'T', 8: 'B', 9: 'G' };
const ANYW = ANY.map(rot13), WORDW = new Set(WORD.map(rot13));
const forms = (s) => { const a = s.replace(/[0-9]/g, (d) => LEET[d] || d), b = s.replace(/1/g, 'L').replace(/[0-9]/g, (d) => LEET[d] || d); return a === b ? [a] : [a, b]; };
const once = (s) => s.replace(/(.)\1+/g, '$1');
const isWord = (t) => WORDW.has(t) || ((/S$/.test(t)) && WORDW.has(t.slice(0, -1))) || ((/ES$/.test(t)) && WORDW.has(t.slice(0, -2)));
export function rude(name) {
const up = String(name).toUpperCase(), squash = up.replace(/[ '\-]/g, '');
for (const f of forms(squash)) {
if (ANYW.some((w) => f.includes(w) || once(f).includes(once(w)))) return true;
if (isWord(f)) return true;
}
for (const tok of up.split(/[ \-]+/)) {
const t = tok.replace(/'/g, ''); if (!t) continue;
for (const f of forms(t)) { if (isWord(f)) return true; if (/(.)\1\1/.test(f) && (isWord(once(f)) || isWord(f.replace(/(.)\1{2,}/g, '$1$1')))) return true; }
}
return false;
}
export function check(raw) {
const t = tidy(raw).trim();
const bad = (why) => ({ ok: false, name: null, why, msg: MSG[why] });
if (!t) return bad('empty');
if (!/^[A-Za-z0-9 '\-]+$/.test(t)) return bad('chars');
if ([...t].length > NAME_MAX) return bad('long');
if (/ {2}/.test(t)) return bad('spaces');
if (!/[A-Za-z0-9]/.test(t)) return bad('chars');
const name = t.toUpperCase();
if (rude(name)) return bad('blocked');
return { ok: true, name, why: null, msg: '' };
}
export function valid(name) { if (name == null || name === '') return null; const c = check(name); return c.ok ? c.name : null; }
export function owner(name) {
const n = valid(name);
if (!n) return 'THE';
if (/S$/.test(n)) return n + "'";
if (/'$/.test(n)) return n;
return n + "'S";
}
export const signLines = (name) => [owner(name), 'GARAGE'];

