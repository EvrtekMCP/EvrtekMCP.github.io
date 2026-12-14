// 12-10 (Evrtek): "the sharing screen when we post the game to other platforms needs to have the santa hat and a tree in
// the share image". The season's two pictures drawn on a 2D canvas in the cards' own neon look: the santa hat (as the
// cars wear it, js/carhat.js: red, a white fur band, the tip flopped to one side with a pompom) and a lit pine (three
// tiers, a gold star, coloured bulbs with a glow). share.js puts them on the share card while UI_FLAGS.santaHat /
// xmasTrees are on; tools/xmasog.mjs bakes them into the link preview (og-degen-drift-xmas.jpg). No page, no DOM: canvas only.

// a soft round glow (additive)
function glow(g, x, y, r, rgb, a = 1) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(0.35, `rgba(${rgb},${a * 0.45})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.restore();
}

// the hat: its brim centred at (x, y), w wide across the brim, leaning by tilt (radians, + leans right); flop: +1 the tip
// falls to the right, -1 to the left
export function hat(g, x, y, w, { tilt = 0, flop = 1 } = {}) {
  const s = w / 100; // drawn on a 100-wide brim
  g.save(); g.translate(x, y); g.rotate(tilt); g.scale(s * flop, s);
  // the crown: from the brim up, over and down to the tip
  const body = new Path2D('M -44 -6 C -40 -50 -18 -92 18 -98 C 46 -102 66 -84 74 -58 C 77 -48 76 -38 72 -30 C 64 -48 52 -62 36 -64 C 28 -40 30 -20 44 -6 Z');
  const gr = g.createLinearGradient(-40, -100, 40, 0); gr.addColorStop(0, '#ff5a6a'); gr.addColorStop(0.45, '#e0182e'); gr.addColorStop(1, '#8e0a1c');
  g.shadowColor = 'rgba(255,60,90,0.55)'; g.shadowBlur = 14; g.fillStyle = gr; g.fill(body); g.shadowBlur = 0;
  // a light along its top edge, a darker fold under the flop
  g.strokeStyle = 'rgba(255,190,200,0.7)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-36, -30); g.bezierCurveTo(-30, -64, -6, -90, 20, -94); g.stroke();
  g.fillStyle = 'rgba(80,0,18,0.45)'; g.beginPath(); g.moveTo(36, -64); g.bezierCurveTo(52, -62, 64, -48, 72, -30); g.bezierCurveTo(60, -40, 48, -46, 36, -46); g.fill();
  // the fur band
  const fur = g.createLinearGradient(0, -22, 0, 10); fur.addColorStop(0, '#ffffff'); fur.addColorStop(1, '#cfd6e6');
  g.fillStyle = fur; g.beginPath(); g.ellipse(0, -4, 54, 15, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.9)'; for (let k = -4; k <= 4; k++) { g.beginPath(); g.arc(k * 12, -4 + (k & 1 ? 9 : -8), 7, 0, Math.PI * 2); g.fill(); }
  // the pompom
  const pp = g.createRadialGradient(68, -34, 2, 72, -28, 17); pp.addColorStop(0, '#ffffff'); pp.addColorStop(1, '#c9d2e4');
  g.fillStyle = pp; g.beginPath(); g.arc(72, -26, 15, 0, Math.PI * 2); g.fill();
  g.restore();
}

const BULBS = ['255,70,70', '80,255,130', '255,200,60', '90,150,255', '255,110,230'];
// the tree: its trunk's foot at (x, y), h tall to the star's tip; seed varies the bulbs
export function tree(g, x, y, h, seed = 1) {
  let r = seed * 9301 + 49297; const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  const s = h / 100;
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = '#4a2a18'; g.fillRect(-4, -10, 8, 10);
  const tiers = [[-10, 36, 34], [-34, 29, 30], [-56, 22, 28]]; // [base y, half width, height]
  tiers.forEach(([by, hw, th], k) => {
    const gr = g.createLinearGradient(-hw, 0, hw, 0); gr.addColorStop(0, ['#0f4a2c', '#13563a', '#176244'][k]); gr.addColorStop(0.55, ['#2a9a5a', '#30a664', '#38b26c'][k]); gr.addColorStop(1, '#0c3a24');
    g.fillStyle = gr; g.beginPath(); g.moveTo(-hw, by); g.quadraticCurveTo(0, by + 5, hw, by); g.lineTo(0, by - th); g.closePath(); g.fill();
  });
  // the star
  glow(g, 0, -86, 22, '255,210,80', 0.9);
  g.fillStyle = '#ffe27a'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i & 1 ? 3.2 : 8; g.lineTo(Math.cos(a) * rr, -86 + Math.sin(a) * rr); } g.closePath(); g.fill();
  // the bulbs: a garland swung across each tier
  let n = 0;
  tiers.forEach(([by, hw, th]) => {
    for (const f of [0.3, 0.72]) {
      const yy = by - th * (1 - f) * 0.9, ww = hw * (1 - (1 - f) * 0.85) * 0.9;
      for (let i = 0; i <= 5; i++) { const t = i / 5, bx = -ww + t * ww * 2, sag = Math.sin(t * Math.PI) * 4, c = BULBS[(n++ + Math.floor(rnd() * 2)) % BULBS.length];
        glow(g, bx, yy + sag, 7, c, 0.9); g.fillStyle = `rgb(${c})`; g.beginPath(); g.arc(bx, yy + sag, 1.8, 0, Math.PI * 2); g.fill(); }
    }
  });
  g.restore();
}

// where a car picture's roof is (art/cars/car-*.svg, 240 x 132): the highest point of its body outline (the long
// traced paths), as [x, y, width of the roof's top run] in the picture's own units
export function roofOf(svg) {
  let pts = [];
  for (const m of svg.matchAll(/ d="([^"]+)"/g)) { const d = m[1]; if ((d.match(/L/g) || []).length < 20) continue; const n = d.match(/-?[\d.]+/g).map(Number); for (let k = 0; k + 1 < n.length; k += 2) pts.push([n[k], n[k + 1]]); }
  pts = pts.filter(([x]) => x > 62 && x < 190); // between the wheels: a wing or a spoiler at the tail can stand higher than the roof if (!pts.length) return [120, 48, 40];
  const top = Math.min(...pts.map((q) => q[1])), run = pts.filter((q) => q[1] <= top + 1.5).map((q) => q[0]), x0 = Math.min(...run), x1 = Math.max(...run);
  return [(x0 + x1) / 2, top, x1 - x0];
}
