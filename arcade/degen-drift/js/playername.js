// DEGEN DRIFT: the player's name (11-28, Evrtek: "Can we also have the garage have a neon sign with the player's name as
// in 'evrtek's garage'. We'd need some rules about name lengths to ensure the sign isn't so big that it can't be
// created."). Dirigent's rules, built to:
//   - each save slot has its own name (garage.js keeps it in the slot's career as p.name; null: none);
//   - 1 to 12 characters after trimming: letters A-Z, digits, space, hyphen, apostrophe; no double spaces; kept and shown
//     in capitals; a small blocklist of rude words (js/data/blocked-names.js) refused with "Pick another name.";
//   - the sign reads NAME'S GARAGE, or NAME' GARAGE when the name ends in S, or THE GARAGE with no name;
//   - the name never leaves the device: no tracking, not on the share card.
// Pure JS, no DOM: the game, the Node tools and the tests share it.
import { ANY, WORD, rot13 } from './data/blocked-names.js?v=1.2.8';

export const NAME_MAX = 12;
export const MSG = {
  chars: 'Letters and numbers only, up to 12.',
  long: 'Letters and numbers only, up to 12.',
  spaces: 'One space between words.',
  blocked: 'Pick another name.',
  empty: 'Type a name, or Skip.',
};
// a phone's keyboard may put in a curly apostrophe or a typographer's hyphen for the plain ones: they count as those
const tidy = (raw) => String(raw ?? '').replace(/[‘’ʼ′]/g, "'").replace(/[‐‑]/g, '-');

// ---- the blocklist
const LEET = { 0: 'O', 1: 'I', 3: 'E', 4: 'A', 5: 'S', 7: 'T', 8: 'B', 9: 'G' };
const ANYW = ANY.map(rot13), WORDW = new Set(WORD.map(rot13));
const forms = (s) => { const a = s.replace(/[0-9]/g, (d) => LEET[d] || d), b = s.replace(/1/g, 'L').replace(/[0-9]/g, (d) => LEET[d] || d); return a === b ? [a] : [a, b]; };
const once = (s) => s.replace(/(.)\1+/g, '$1'); // FUUUCK -> FUCK
const isWord = (t) => WORDW.has(t) || ((/S$/.test(t)) && WORDW.has(t.slice(0, -1))) || ((/ES$/.test(t)) && WORDW.has(t.slice(0, -2)));
// true when the name (capitals, already checked for its characters) holds a word on the list
export function rude(name) {
  const up = String(name).toUpperCase(), squash = up.replace(/[ '\-]/g, '');
  for (const f of forms(squash)) {
    if (ANYW.some((w) => f.includes(w) || once(f).includes(once(w)))) return true;
    if (isWord(f)) return true; // the whole name run together (A S S, S-E-X)
  }
  for (const tok of up.split(/[ \-]+/)) {
    const t = tok.replace(/'/g, ''); if (!t) continue;
    // (stretched on purpose: a run of three or more read as one letter, or as two)
    for (const f of forms(t)) { if (isWord(f)) return true; if (/(.)\1\1/.test(f) && (isWord(once(f)) || isWord(f.replace(/(.)\1{2,}/g, '$1$1')))) return true; }
  }
  return false;
}

// ---- the rules
// check(raw): { ok, name (trimmed, in capitals, when ok), why ('empty' | 'chars' | 'long' | 'spaces' | 'blocked'), msg }.
// An empty box is not ok (why 'empty'); the screens say nothing about it while it is being typed in, and Skip is how
// a player goes without a name.
export function check(raw) {
  const t = tidy(raw).trim();
  const bad = (why) => ({ ok: false, name: null, why, msg: MSG[why] });
  if (!t) return bad('empty');
  if (!/^[A-Za-z0-9 '\-]+$/.test(t)) return bad('chars'); // (before capitals: the German sharp s turns into SS)
  if ([...t].length > NAME_MAX) return bad('long');
  if (/ {2}/.test(t)) return bad('spaces');
  if (!/[A-Za-z0-9]/.test(t)) return bad('chars'); // 11-28 (Dirigent): at least one letter or number, never only dashes and apostrophes
  const name = t.toUpperCase();
  if (rude(name)) return bad('blocked');
  return { ok: true, name, why: null, msg: '' };
}
// a saved name as the game uses it: the name when it keeps the rules, else null (an older save, a skipped one, or one
// edited by hand)
export function valid(name) { if (name == null || name === '') return null; const c = check(name); return c.ok ? c.name : null; }

// ---- the sign: the owner on the first line, GARAGE under it
// NAME'S, NAME' when it ends in S, THE with no name. (A name that already ends in an apostrophe gets nothing more:
// JAMES' reads JAMES' GARAGE.)
export function owner(name) {
  const n = valid(name);
  if (!n) return 'THE';
  if (/S$/.test(n)) return n + "'";
  if (/'$/.test(n)) return n;
  return n + "'S";
}
export const signLines = (name) => [owner(name), 'GARAGE'];
