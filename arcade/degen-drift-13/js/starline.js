
const S = 'M12 1.8l3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.6 5.7 21.2l1.5-7.1L1.8 9.2 9 8.4z';
const SH = 'M12 1.4l8.6 3.2v7.2c0 5.6-3.9 8.9-8.6 10.8-4.7-1.9-8.6-5.2-8.6-10.8V4.6z';
const one = (k) => { const deg = k === 3, d = deg ? SH : S, art = (c) => `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/>${deg ? '<circle cx="12" cy="11.4" r="4.7"/><circle class="hub" cx="12" cy="11.4" r="1.7"/>' : ''}</svg>`; return `<span class="hst${deg ? ' deg' : ''}"><u></u>${art('b')}${art('p')}${art('f')}</span>`; };
export class StarLine {
constructor(g) {
this.g = g; const top = g.hud.root.querySelector('.hud-top');
this.el = document.createElement('div'); this.el.className = 'hstars'; this.el.setAttribute('aria-hidden', 'true');
this.el.innerHTML = [0, 1, 2, 3].map(one).join(''); top.insertBefore(this.el, top.firstChild);
this.st = [...this.el.children].map((e) => ({ e, f: e.querySelector('.f').style, p: e.querySelector('.p').style, a: -1, b: -1 }));
this.run = null; this.n = 0;
}
frame(car, sc, run) {
const g = this.g, c = g.course; if (g.duel || g.pg || !c.stars) return;
const L = this.lines && this.of === c ? this.lines : (this.of = c, this.lines = [...c.stars, c.degenerate]), T = sc.total, live = T + (sc.acc > 0 ? sc.acc * sc.mult : 0);
let n = 0; while (n < 4 && T >= L[n]) n++;
if (this.run !== run || n < this.n) { this.run = run; this.n = n; this.st.forEach((x, k) => { x.e.classList.remove('pop'); x.e.classList.toggle('lit', k < n); x.a = x.b = -1; }); }
for (let k = 0; k < 4; k++) {
const x = this.st[k], from = k ? L[k - 1] : 0, at = (v) => Math.max(0, Math.min(1, (v - from) / (L[k] - from)));
const a = Math.round(at(T) * 50), b = k === n ? Math.round(at(live) * 50) : a, clip = (q) => `inset(0 ${q >= 50 ? 0 : (92 - q * 1.68).toFixed(1)}% 0 0)`;
if (a !== x.a) { x.a = a; x.f.clipPath = clip(a); } if (b !== x.b) { x.b = b; x.p.clipPath = clip(b); }
}
if (n > this.n) {
for (let k = this.n; k < n; k++) { const e = this.st[k].e; e.classList.add('lit', 'pop'); }
this.n = n; g.sound.ui('star');
}
const deg = this.n >= 3; if (deg !== this.deg) { this.deg = deg; this.el.classList.toggle('three', deg); }
}
}

