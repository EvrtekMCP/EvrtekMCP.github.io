// Christmas dress for reimertek.com (Evrtek, 2026-12-10: "christmas up the entire website").
// One switch for the whole site: the inline gate in every page's <head> (components/Xmas.astro and
// the homepage's copy) adds class "xmas" to <html> between 1 December and 6 January, unless the
// address has ?xmas=off. This file and xmas.css only act when that class is there, and the 3D
// room's tree (arcade-room/xmas3d.js) checks the same class. To take it all down: set XMAS_ON to
// false in src/xmas.ts (or just let the date pass).
//
// Three things, all decoration (aria-hidden, no pointer events, nothing stored, nothing fetched):
//   1. a strand of bulbs hanging under the top bar, drawn to the bar's width and redrawn on resize;
//   2. light snow over the page (a canvas; it stops when the tab is hidden, and never runs for
//      anyone who asked for reduced motion);
//   3. on the ordinary pages, a little tree beside the page title (the homepage has its own in 3D).
(() => {
	const root = document.documentElement;
	if (!root.classList.contains('xmas')) return;
	const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
	const NS = 'http://www.w3.org/2000/svg';
	const COLS = ['#ff3b4f', '#ffcc33', '#3dff7a', '#53e6ff', '#ff4fa3', '#ff8a2e'];

	/* ------------------------------------------------------------ 1. the lights */
	function strand(header) {
		const box = document.createElement('div');
		box.className = 'xmas-lights';
		box.setAttribute('aria-hidden', 'true');
		header.appendChild(box);
		let lastW = 0;
		const draw = () => {
			const w = Math.round(header.getBoundingClientRect().width);
			if (!w || w === lastW) return;
			lastW = w;
			const span = w < 640 ? 92 : 128; // hook to hook
			const hooks = Math.max(2, Math.round(w / span));
			const step = w / hooks;
			const sag = w < 640 ? 9 : 12;
			const svg = document.createElementNS(NS, 'svg');
			svg.setAttribute('width', w);
			svg.setAttribute('height', 34);
			svg.setAttribute('viewBox', `0 0 ${w} 34`);
			let d = '';
			const bulbs = [];
			const perSpan = w < 640 ? 4 : 5;
			for (let h = 0; h < hooks; h++) {
				const x0 = h * step, x1 = x0 + step;
				d += `${h ? '' : `M${x0} 2`} Q${(x0 + x1) / 2} ${2 + sag * 2} ${x1} 2 `;
				for (let k = 0; k < perSpan; k++) {
					const t = (k + 0.5) / perSpan;
					// the quadratic's height at t, so each bulb hangs from the wire
					const y = 2 + 2 * t * (1 - t) * sag * 2;
					bulbs.push([x0 + t * step, y]);
				}
			}
			const wire = document.createElementNS(NS, 'path');
			wire.setAttribute('d', d);
			wire.setAttribute('class', 'wire');
			svg.appendChild(wire);
			bulbs.forEach(([x, y], i) => {
				const g = document.createElementNS(NS, 'g');
				const col = COLS[i % COLS.length];
				const tilt = ((i * 37) % 30) - 15;
				g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${tilt})`);
				g.setAttribute('class', 'bulb');
				g.style.setProperty('--c', col);
				g.style.animationDelay = `${-((i * 0.73) % 3.1).toFixed(2)}s`;
				g.style.animationDuration = `${(2.2 + ((i * 0.41) % 1.6)).toFixed(2)}s`;
				g.innerHTML = '<rect class="cap" x="-2.2" y="0" width="4.4" height="3.4" rx="0.8"/><ellipse class="glow" cx="0" cy="9.5" rx="7" ry="8"/><ellipse class="glass" cx="0" cy="8.6" rx="3.3" ry="5.4"/><ellipse class="shine" cx="-1.1" cy="6.8" rx="0.9" ry="1.6"/>';
				svg.appendChild(g);
			});
			box.replaceChildren(svg);
		};
		draw();
		new ResizeObserver(draw).observe(header);
	}

	/* --------------------------------------------------------------- 2. the snow */
	function snow() {
		if (reduce) return;
		const c = document.createElement('canvas');
		c.className = 'xmas-snow';
		c.setAttribute('aria-hidden', 'true');
		document.body.appendChild(c);
		const ctx = c.getContext('2d');
		let W = 0, H = 0, dpr = 1, flakes = [];
		const make = (y) => {
			const z = Math.random(); // 0 far, 1 near
			return { x: Math.random() * W, y: y ?? Math.random() * H, r: 0.8 + z * 2.2, vy: 18 + z * 42, sway: 10 + z * 22, ph: Math.random() * 6.28, f: 0.3 + Math.random() * 0.7, a: 0.35 + z * 0.55 };
		};
		const size = () => {
			dpr = Math.min(window.devicePixelRatio || 1, 2);
			W = innerWidth; H = innerHeight;
			c.width = W * dpr; c.height = H * dpr;
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			const n = Math.min(170, Math.round((W * H) / 9000));
			while (flakes.length < n) flakes.push(make());
			flakes.length = n;
		};
		size();
		addEventListener('resize', size);
		let last = performance.now(), raf = 0;
		const tick = (now) => {
			const dt = Math.min(0.05, (now - last) / 1000);
			last = now;
			ctx.clearRect(0, 0, W, H);
			ctx.fillStyle = '#fff';
			const t = now / 1000;
			for (const p of flakes) {
				p.y += p.vy * dt;
				if (p.y > H + 6) Object.assign(p, make(-6));
				const x = p.x + Math.sin(t * p.f + p.ph) * p.sway;
				ctx.globalAlpha = p.a;
				ctx.beginPath();
				ctx.arc(x, p.y, p.r, 0, 6.2832);
				ctx.fill();
			}
			raf = requestAnimationFrame(tick);
		};
		raf = requestAnimationFrame(tick);
		document.addEventListener('visibilitychange', () => {
			cancelAnimationFrame(raf);
			if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); }
		});
	}

	/* ---------------------------------------------------------------- 3. a tree */
	function tree(head) {
		const wrap = document.createElement('div');
		wrap.className = 'xmas-tree';
		wrap.setAttribute('aria-hidden', 'true');
		// A neon-arcade tree: three tiers, tinsel, bulbs that twinkle, a star, two presents.
		let bulbs = '';
		const spots = [[100, 70], [84, 92], [118, 96], [70, 128], [102, 124], [134, 132], [58, 166], [90, 160], [122, 168], [150, 162], [76, 196], [112, 200], [144, 194], [48, 198], [100, 182]];
		spots.forEach(([x, y], i) => {
			bulbs += `<circle class="orn" cx="${x}" cy="${y}" r="${i % 3 ? 4.2 : 5.4}" style="--c:${COLS[i % COLS.length]};animation-delay:${-((i * 0.61) % 2.7).toFixed(2)}s"/>`;
		});
		wrap.innerHTML = `<svg viewBox="0 0 200 260" width="200" height="260">
			<defs>
				<linearGradient id="xt-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1f8f5a"/><stop offset="1" stop-color="#0c4a35"/></linearGradient>
				<radialGradient id="xt-h" cx="0.5" cy="0.55" r="0.5"><stop offset="0" stop-color="#ffcc33" stop-opacity="0.35"/><stop offset="1" stop-color="#ffcc33" stop-opacity="0"/></radialGradient>
			</defs>
			<ellipse cx="100" cy="150" rx="100" ry="112" fill="url(#xt-h)"/>
			<rect x="91" y="214" width="18" height="22" rx="2" fill="#5a3420"/>
			<path d="M100 34 L140 96 L122 96 L160 152 L138 152 L180 216 L20 216 L62 152 L40 152 L78 96 L60 96 Z" fill="url(#xt-g)" stroke="#3dff7a" stroke-opacity="0.55" stroke-width="2" stroke-linejoin="round"/>
			<path class="tinsel" d="M74 104 Q104 118 132 100 M56 160 Q100 178 148 156 M40 210 Q96 226 166 206" fill="none" stroke="#ffd86b" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="1 6"/>
			${bulbs}
			<path class="star" d="M100 6 L107 24 L126 24 L111 35 L117 53 L100 42 L83 53 L89 35 L74 24 L93 24 Z"/>
			<rect x="38" y="222" width="38" height="30" rx="3" fill="#ff4fa3"/><rect x="54" y="222" width="6" height="30" fill="#ffe7f2"/><rect x="38" y="232" width="38" height="6" fill="#ffe7f2"/>
			<rect x="124" y="228" width="44" height="24" rx="3" fill="#53e6ff"/><rect x="142" y="228" width="7" height="24" fill="#0b2a52"/><rect x="124" y="236" width="44" height="6" fill="#0b2a52"/>
			<ellipse cx="100" cy="254" rx="92" ry="6" fill="#f4f6ff" opacity="0.85"/>
		</svg>`;
		head.classList.add('xmas-head');
		head.appendChild(wrap);
	}

	const start = () => {
		const header = document.querySelector('header.site-top, header.top');
		if (header) strand(header);
		snow();
		const head = document.querySelector('.page-head');
		if (head) tree(head);
	};
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
	else start();
})();
