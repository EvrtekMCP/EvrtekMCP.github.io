
export const FAMILY = { 'Turbo four': 'four', 'Straight six': 'six', 'Twin-turbo six': 'six', V8: 'v8', 'Old V8': 'v8', 'Supercharged V8': 'v8', 'Big-block V8': 'v8', Rotary: 'rotary', 'Twin-turbo V6': 'v6', 'Flat six': 'flat' };
export const familyOf = (C) => FAMILY[C.car.engine] || 'four';
export const induceOf = (C) => { const I = C.car.induction || {}, n = I.name || ''; return { bought: /twin blowers/i.test(n) ? 'blowers' : /blower/i.test(n) ? 'blower' : I.kind === 'super' ? 'super' : /hybrid/i.test(n) ? 'twin' : 'turbo', factory: /Twin-turbo/.test(C.car.engine) ? 'twin' : /Turbo/.test(C.car.engine) ? 'turbo' : /Supercharged/.test(C.car.engine) ? 'super' : null }; };
export function bayOf(C) {
const { S, B } = C, W = B.wheels, top = (z, x = 0) => S.topAt(z, Math.abs(x)) - 0.03;
if (C.id === 'zenith') { const z = W.r - 0.16; return { rear: true, dir: -1, at: [0, 0.42, z], long: z - (S.zR + 0.12), half: S.track(W.r) / 2 - W.tw / 2 - 0.05, low: 0.16, top, lid: { z: [S.zR + 0.12, B.cabin.glassEnd - 0.06], half: Math.min(0.62, S.halfAt((S.zR + B.cabin.glassEnd) / 2, 0.8) * 0.82) } }; }
const z = B.cabin.screen + 0.1, end = S.zF - 0.3;
return { rear: false, dir: 1, at: [0, 0.4, z], long: end - z, half: S.track(W.f) / 2 - W.tw / 2 - 0.09, low: 0.16, top, lid: { z: [B.cabin.screen + 0.03, S.bonnet[1] - 0.04], half: S.halfAt(W.f, S.topAt(W.f, 0) - 0.06) * 0.8 } };
}

