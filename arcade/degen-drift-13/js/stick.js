
export function shapeStick(x, S, A) {
const g = A.launchGrip || 0, a = Math.abs(x);
if (!g || !(a > 0)) return x;
const dz = S.stickDead || 0, n = a <= dz ? 0 : Math.min(1, (a - dz) / (1 - dz));
const shaped = Math.sign(x) * Math.pow(n, S.stickCurve || 1);
return x + (shaped - x) * Math.min(1, g);
}

