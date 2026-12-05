// DEGEN DRIFT: the words a player name may not hold (11-28, the garage's name sign; Dirigent's rules: a small blocklist
// for a PG-13 game, refused with "Pick another name."). js/playername.js reads it; nothing else does.
// The words are kept ROT13-encoded (each letter moved 13 places along: A<->N, B<->O, ...), so this file does not read as a
// list of slurs to anyone who opens the game's source. To add one, encode it the same way (ROT13 is its own inverse):
//   node -e "console.log(process.argv[1].toUpperCase().replace(/[A-Z]/g, (c) => String.fromCharCode((c.charCodeAt(0) - 52) % 26 + 65)))" word
//   ANY:  refused wherever it sits in the name, once spaces, hyphens and apostrophes are taken out (no innocent name
//         holds one of these)
//   WORD: refused only as a whole word of the name (or with an S on it), or as the whole name run together: short words
//         that hide inside innocent names (the S-word in SUSSEX, the A-word in CASSIDY, the C-word in HANCOCK)
export const ANY = [
  'SHPX', 'FUVG', 'PHAG', 'AVTTRE', 'AVTTN', 'SNTTBG', 'OVGPU', 'JUBER', 'FYHG', 'JNAXRE', 'GJNG', 'QVYQB', 'WVMM',
  'CRAVF', 'INTVAN', 'CBEA', 'OBYYBPX', 'NFFUBYR', 'NEFRUBYR', 'ONFGNEQ', 'ERGNEQ', 'UVGYRE', 'PYVG', 'EVZWBO',
  'OYBJWBO', 'UNAQWBO', 'PHZFUBG', 'BETNFZ', 'ZVYS', 'URAGNV', 'CRQBCUVYR', 'VAPRFG', 'ZBYRFG', 'JRGONPX',
  'XVYYLBHEFRYS', 'GRFGVPYR', 'FPEBGHZ', 'RERPGVBA', 'OHXXNXR',
];
export const WORD = [
  'NFF', 'NEFR', 'QVPX', 'PBPX', 'GVG', 'GVGF', 'GVGGL', 'PHZ', 'NANY', 'NAHF', 'FRK', 'FRKL', 'ENCR', 'CVFF', 'CEVPX',
  'CHFFL', 'AHQR', 'BETL', 'OBARE', 'FRZRA', 'FCREZ', 'FCHAX', 'JNAX', 'CRQB', 'AVC', 'SNT', 'UBZB', 'YRFOB', 'QLXR',
  'GENAAL', 'PUVAX', 'TBBX', 'FCVP', 'XVXR', 'PBBA', 'CNXV', 'WNC', 'ARTEB', 'ANMV', 'XXX', 'XLF', 'ENCVFG', 'UBEAL',
];
// back to plain capitals (ROT13 undoes itself)
export const rot13 = (s) => s.replace(/[A-Z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 65 + 13) % 26) + 65));
