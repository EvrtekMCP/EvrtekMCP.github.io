
const box = (x, z, x0, z0, x1, z1) => Math.min(x - x0, x1 - x, z - z0, z1 - z);
const inR = (x, z, r) => x > r[0] && x < r[2] && z > r[1] && z < r[3];
export function plan(ctx) {
if (ctx.hbrPlan) return ctx.hbrPlan;
const id = ctx.course.id, P = { id, deck: -0.5, sea: ctx.course.seaLevel ?? -1.6, bed: -14, pitFloor: -10.6, k: 0, dry: null, yards: [], reefers: [], setts: null, planks: null, far: null, cell: 10, mPit: 16 };
const T = ctx.track, dC = (x, z) => { const nr = ctx.nearRoad(x, z, 1); return nr ? nr.d - T.half[nr.i] : 1e4; };
let raw;
if (id === 'drydock-run') {
P.pit = [-156, 262, -114, 480]; P.dry = [-156, 262, -114, 437.6]; P.far = [330, -220, 560, 430];
P.yards = [{ r: [-438, -40, -72, 220], ax: 0 }, { r: [-640, -250, -474, 430], ax: 1 }, { r: [-470, -250, 36, -134], ax: 0 }, { r: [-440, 256, -262, 430], ax: 1 }];
P.pitFloor = -7.2;
raw = (x, z) => { let d = box(x, z, -650, -262, 46, 444); P.k = 0; const p = box(x, z, ...P.pit); if (-p < d) { d = -p; P.k = 3; } const f = box(x, z, ...P.far); if (f > d) { d = f; P.k = 2; } return d; };
} else if (id === 'salt-pier') {
P.planks = (x) => x > 322; P.far = [640, -260, 860, 420]; P.quay = [500, 34, 550, 136];
P.yards = [{ r: [18, -34, 176, 184], ax: 0 }, { r: [-300, -170, -70, 330], ax: 1 }, { r: [20, 212, 300, 330], ax: 0 }];
raw = (x, z) => { let d = box(x, z, -310, -175, 318, 334); P.k = 0; if (x > 296) { const c = 13 - dC(x, z); if (c > d) { d = c; P.k = 1; } const q = box(x, z, ...P.quay); if (q > d) { d = q; P.k = 0; } } const f = box(x, z, ...P.far); if (f > d) { d = f; P.k = 2; } return d; };
} else if (id === 'blacktide-market') {
const inner = (x, z) => x < 611 && z > 60 && z < 262 && (x < 537 || (z > 190 ? Math.hypot(x - 537, z - 190) : z < 134 ? Math.hypot(x - 537, z - 134) : x - 537) < 73);
P.inner = inner; P.setts = [-40, 226, 430, 380]; P.far = [-40, -470, 520, -330]; P.light = [606, 268];
P.yards = [{ r: [24, -24, 250, 170], ax: 0 }, { r: [-190, -150, -66, 376], ax: 1 }];
P.reefers = [[-26, 60, -10, 250]];
raw = (x, z) => {
let d = box(x, z, -196, -154, 430, 376); P.k = 0;
if (x > 404) { const c = 13.5 - dC(x, z); if (c > d) { d = c; P.k = inner(x, z) ? 0 : 2; } const kn = 13 - Math.hypot(x - P.light[0], z - P.light[1]); if (kn > d) { d = kn; P.k = 2; } }
const f = box(x, z, ...P.far); if (f > d) { d = f; P.k = 2; } return d;
};
} else {
P.deck = 0.35; P.bed = -16; P.pass = true;
P.clip = (x, z) => x > -254 && x < 299 && z < 30; raw = (x, z) => { void x; P.k = 0; return z + 21; };
}
P.sdf = raw;
P.zone = (x, z) => {
if (P.planks && P.planks(x, z)) return 2;
if (P.setts && inR(x, z, P.setts)) return 3;
for (const Y of P.yards) if (inR(x, z, Y.r)) return 1;
return 0;
};
ctx.hbrPlan = P;
return P;
}

