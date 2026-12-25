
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
export const rot13 = (s) => s.replace(/[A-Z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 65 + 13) % 26) + 65));

