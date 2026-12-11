// Christmas in the arcade room (Evrtek, 2026-12-10). Loaded by room3d.js only while <html> has the
// "xmas" class (the site-wide gate, src/xmas.ts). Adds, all low-poly and cheap:
//   - a tree on the carpet by the window, lit with twinkling bulbs, a star and presents;
//   - a strand of bulbs scalloped along the top of the big window;
//   - snow falling outside the window, and a drift along its bottom edge.
// Returns tick(time), which room3d.js calls every frame.
export function addXmas({ THREE, scene, WIN, WALL_Z, radialTex }) {
	const COLS = [0xff3b4f, 0xffcc33, 0x3dff7a, 0x53e6ff, 0xff4fa3, 0xff8a2e].map((c) => new THREE.Color(c));
	const twinkles = []; // { mesh, base[], phase[] }

	function bulbSet(points, radius) {
		const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(radius, 10, 8), new THREE.MeshBasicMaterial({ fog: false }), points.length);
		const m = new THREE.Matrix4();
		const base = [], phase = [];
		points.forEach((p, i) => {
			m.makeTranslation(p.x, p.y, p.z);
			mesh.setMatrixAt(i, m);
			const c = COLS[i % COLS.length];
			base.push(c);
			phase.push((i * 2.39) % 6.283);
			mesh.setColorAt(i, c);
		});
		scene.add(mesh);
		twinkles.push({ mesh, base, phase });
		return mesh;
	}

	/* ------------------------------------------------------------------ the tree */
	function tree(x, z, scale) {
		const g = new THREE.Group();
		g.position.set(x, 0, z);
		g.scale.setScalar(scale);
		const needles = new THREE.MeshLambertMaterial({ color: 0x1f7a4a, emissive: 0x06281a, flatShading: true });
		const tiers = [[0.95, 1.0, 0.45], [0.75, 0.85, 0.95], [0.55, 0.75, 1.4], [0.34, 0.6, 1.82]]; // radius, height, base y
		for (const [r, h, y] of tiers) {
			const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9, 1), needles);
			cone.position.y = y + h / 2;
			cone.rotation.y = y * 1.7;
			g.add(cone);
		}
		const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.5, 8), new THREE.MeshLambertMaterial({ color: 0x4a2a18 }));
		trunk.position.y = 0.25;
		g.add(trunk);
		// star
		const s = new THREE.Shape();
		for (let i = 0; i < 10; i++) {
			const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.07 : 0.17;
			i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
		}
		const star = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false }), new THREE.MeshBasicMaterial({ color: 0xffd84a }));
		star.geometry.center();
		star.position.y = 2.5;
		g.add(star);
		const glow = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.8), new THREE.MeshBasicMaterial({ map: radialTex, color: 0xffb040, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }));
		glow.position.set(0, 1.35, -0.6);
		g.add(glow);
		const starGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: radialTex, color: 0xffd84a, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
		starGlow.position.set(0, 2.5, 0.05);
		g.add(starGlow);
		// presents
		const wrap = [[0xff4fa3, 0xffe7f2], [0x53e6ff, 0x0b2a52], [0xffcc33, 0xb0182c], [0x8a5cff, 0xffd84a]];
		[[-0.55, 0.45, 0.34, 0.26], [0.5, 0.42, 0.3, 0.34], [0.05, 0.75, 0.26, 0.2], [-0.2, -0.6, 0.3, 0.24]].forEach(([px, pz, w, h], i) => {
			const [c1, c2] = wrap[i];
			const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, w * 0.9), new THREE.MeshLambertMaterial({ color: c1, emissive: new THREE.Color(c1).multiplyScalar(0.15) }));
			box.position.set(px, h / 2, pz);
			box.rotation.y = i * 0.7;
			const ribA = new THREE.Mesh(new THREE.BoxGeometry(w + 0.01, h + 0.01, 0.05), new THREE.MeshLambertMaterial({ color: c2 }));
			const ribB = new THREE.Mesh(new THREE.BoxGeometry(0.05, h + 0.01, w * 0.9 + 0.01), ribA.material);
			box.add(ribA, ribB);
			g.add(box);
		});
		scene.add(g);
		g.updateMatrixWorld(true);
		// bulbs: a spiral down the cone's outline, in world space
		const pts = [];
		const n = 46;
		for (let i = 0; i < n; i++) {
			const t = i / (n - 1);
			const y = 2.25 - t * 1.75;
			const r = 0.08 + t * 0.86;
			const a = i * 2.4;
			pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r).applyMatrix4(g.matrixWorld));
		}
		bulbSet(pts, 0.03 * scale);
		return { star, starGlow };
	}
	const t1 = tree(3.55, -6.3, 1.05);

	/* ------------------------------------------------ the strand along the window */
	{
		const pts = [];
		const spans = 9, sag = 0.22, perSpan = 7, y = WIN.y1 - 0.05, z = WALL_Z + 0.2;
		const w = (WIN.x1 - WIN.x0) / spans;
		const wire = [];
		for (let s = 0; s < spans; s++) {
			const x0 = WIN.x0 + s * w;
			for (let k = 0; k <= 12; k++) {
				const t = k / 12;
				wire.push(new THREE.Vector3(x0 + t * w, y - 4 * t * (1 - t) * sag, z));
			}
			for (let k = 0; k < perSpan; k++) {
				const t = (k + 0.5) / perSpan;
				pts.push(new THREE.Vector3(x0 + t * w, y - 4 * t * (1 - t) * sag - 0.05, z));
			}
		}
		scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(wire), new THREE.LineBasicMaterial({ color: 0x1c3a28 })));
		bulbSet(pts, 0.04);
	}

	/* ---------------------------------------------------------- snow outside */
	const N = 1100;
	const pos = new Float32Array(N * 3), spd = new Float32Array(N), ph = new Float32Array(N);
	const zBack = WALL_Z - 0.19, zFront = WALL_Z - 0.03;
	for (let i = 0; i < N; i++) {
		pos[i * 3] = WIN.x0 + Math.random() * (WIN.x1 - WIN.x0);
		pos[i * 3 + 1] = WIN.y0 + Math.random() * (WIN.y1 - WIN.y0);
		pos[i * 3 + 2] = zBack + Math.random() * (zFront - zBack);
		spd[i] = 0.18 + Math.random() * 0.3;
		ph[i] = Math.random() * 6.283;
	}
	const snowGeo = new THREE.BufferGeometry();
	snowGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
	const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xf2f4ff, size: 0.08, map: radialTex, transparent: true, opacity: 0.95, depthWrite: false, fog: false }));
	scene.add(snow);
	// the drift along the bottom of the view, outside the glass
	{
		const s = new THREE.Shape();
		const w0 = WIN.x0 - 0.1, w1 = WIN.x1 + 0.1;
		s.moveTo(w0, 0);
		for (let i = 0; i <= 40; i++) {
			const x = w0 + (i / 40) * (w1 - w0);
			s.lineTo(x, 0.12 + 0.07 * Math.sin(i * 0.9) + 0.05 * Math.sin(i * 2.3 + 1));
		}
		s.lineTo(w1, 0);
		const drift = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: 0xc9d2f2, fog: false }));
		drift.position.set(0, WIN.y0, WALL_Z - 0.04);
		scene.add(drift);
	}

	const tmp = new THREE.Color();
	let last = 0;
	return function tick(time) {
		const dt = last ? Math.min(0.05, time - last) : 0;
		last = time;
		for (let i = 0; i < N; i++) {
			let y = pos[i * 3 + 1] - spd[i] * dt;
			if (y < WIN.y0) y = WIN.y1;
			pos[i * 3 + 1] = y;
			pos[i * 3] += Math.sin(time * 0.8 + ph[i]) * 0.04 * dt;
		}
		snowGeo.attributes.position.needsUpdate = true;
		for (const tw of twinkles) {
			for (let i = 0; i < tw.base.length; i++) {
				const k = 0.55 + 0.45 * Math.max(0, Math.sin(time * 2.1 + tw.phase[i]));
				tw.mesh.setColorAt(i, tmp.copy(tw.base[i]).multiplyScalar(k));
			}
			tw.mesh.instanceColor.needsUpdate = true;
		}
		t1.star.rotation.y = Math.sin(time * 0.7) * 0.5;
		t1.starGlow.material.opacity = 0.65 + 0.2 * Math.sin(time * 2.3);
	};
}
