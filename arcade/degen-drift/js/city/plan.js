// DEGEN DRIFT: THE CITY PLAN (12-03, ruling 68; Evrtek: "the worlds, should appear as a city map, each 'world' would be like a
// district within the city. This could lead to free driving mode in a later release so the city layout should be logical.
// From the same world map, we should see the 'garage' and the 'car Shop'."). One plan, the single source: the map screen
// (js/city/map.js) draws it now; a free-drive mode can be built from the same numbers later. Pure data and two small
// helpers, no DOM, no imports.
//
// UNITS AND AXES. Metres. x runs EAST, y runs NORTH, from the south-west corner of the frame (VIEW). A course's own points
// (js/courses/*.js) have +x running WEST and z NORTH (route.js miniMap); placeCourse() turns them into this frame.
//
// THE LOGIC (why each district sits where it does), read with the course files' own scenery:
//   A port city on a bay that opens to the sea in the south (EMBER BAY PASS's file already has the sea south and the
//   mountains north). The progression runs out and up: the docks at sea level, the dry country inland, the forest ridge,
//   the downtown towers, the high peak, an island volcano out to sea, and a road in the sky.
//   HARBOUR   the working port on the bay's west shore, where the canyon's river reaches the sea (ports grow at river
//             mouths). Container yard, a pier into the bay (SALT PIER), the breakwater with the fish market on it and water
//             both sides (BLACKTIDE MARKET), and EMBER BAY PASS climbing off the harbour front into the first pines. You
//             start here, so THE GARAGE is here: a dock workshop by the harbour gate.
//   CANYON    the dry plateau inland to the west, cut by that same river (the "wash" SNAKEBITE SPINE climbs). Red rock and
//             mesas, the first drive out of town. Reached up the river road from the harbour.
//   MOUNTAIN  the forested ridge behind the city to the north. The pass road climbs off the freeway through a tunnel and
//   PASS      over the gorge the mountain river cut (WIDOWMAKER GORGE), up to the ridge where TIMBER's sawmill stands.
//   NEON CITY downtown, across the bay from the docks: the skyline you see from the harbour on day one, the one Portero's
//             key art paints. Street circuits on the grid, the plaza, MIDNIGHT INTERCHANGE where the freeway meets the
//             grid. It is the fourth world, not the second: downtown is borrowed for the night only for drivers with a name.
//   SUMMIT    the high massif rising straight behind downtown (as a peak stands over Cape Town or Hong Kong), about
//             1,450 m: reached up the summit road from downtown or along the ridge road from the pass. Snow above the
//             clouds at dawn; the crag of THREE KNIVES on its seaward shoulder; CLOUDBREAK CROWN at the top.
//   CALDERA   a volcanic island offshore to the south-east, sea on every side (its file says so), reached by the causeway
//             off downtown's south-east shore. Black sand coast, lava river, the crater rim.
//   STARWAY   the finale: a skyway that leaves the summit's crown, the highest road in the land, and keeps climbing out
//             over the eastern sea to a thunderstorm that never moves. "Nobody built it": no pylons, it hangs.
//   THE CAR SHOP stands on the bay-head boulevard between the docks and downtown (where car showrooms gather, on the main
//             road at a town's edge), outside every district, because it is open from the first minute whatever is locked.
//   THE PROVING GROUNDS (the open lot, 12-02) are on the flat coast west of the harbour, by the coast road.
//
// ROADS form a real network (NODES are the junctions; a road is a list of node names and points). The ring: the COAST ROAD
// along the water (south side) and the FOOTHILL FREEWAY behind the city (north side), joined west of the harbour and at the
// causeway. Off the ring: the river road up to the canyon, the pass road (tunnel, gorge bridge) to the ridge, the ridge
// road east to the summit, the summit road up from downtown, the bay bridge across the bay, the causeway to the island and
// the island's coast road, and the skyway. Kinds: freeway, arterial, local, and per segment bridge / tunnel / sky.
//
// FOR A LATER FREE DRIVE (what this plan gives and what it does not, honestly): the layout, the junctions and every road's
// line, the kinds, the bridges and tunnels, a coarse height field (TERRAIN: heightAt()), the coast, the island, rivers,
// and where each course's own road lies (placeCourse()). It does not give road widths and lanes beyond the kind, real
// grades along the arterials (heightAt is a smooth guess), how a course's own road joins the arterial at its gate (the
// course files are built as closed loops in their own coordinates and their scenery assumes they are alone), building
// footprints, or traffic rules. Those are the free-drive build's work, from these numbers.

// the frame the map must always show whole (everything that matters is inside it)
export const VIEW = { x0: 0, y0: -150, x1: 18400, y1: 8600 };

// the mainland, clockwise from far north-west; it runs on past the frame so a wider screen shows more land and sea
export const LAND = [
  [-8000, 17000], [16900, 17000], [16700, 9800], [16300, 7900], [15950, 6700], [15550, 5500], [15050, 4600], [14250, 3700],
  [13350, 2900], [12650, 2300], [12050, 1900], [11250, 1650], [10350, 1700], [9900, 2150], [9700, 2800], [9600, 3500],
  [9300, 4200], [8700, 4650], [7900, 4850], [7000, 4800], [6100, 4550], [5600, 4100], [5350, 3400], [5200, 2600],
  [5100, 1900], [4800, 1550], [4200, 1450], [3400, 1900], [2700, 2350], [2560, 2470], [2390, 2460], [2200, 2250],
  [1200, 2150], [0, 2300], [-8000, 2400],
];
// the breakwater: a quay wall out into the bay mouth from the harbour's south point (BLACKTIDE MARKET's fish stalls on it)
export const BREAKWATER = [[4250, 1460], [4400, 1240], [5000, 1000], [5800, 990], [6420, 1260]];
// the piers off the harbour's quay into the bay (SALT PIER runs out along the first)
export const PIERS = [[[5180, 2250], [6050, 2250]], [[5260, 2850], [5800, 2850]], [[5380, 3650], [5850, 3650]]];
// the caldera's island
export const ISLAND = [
  [13600, 1200], [13750, 1750], [14150, 2200], [14800, 2450], [15500, 2420], [16200, 2200], [16700, 1750], [16900, 1200],
  [16700, 600], [16200, 250], [15400, 120], [14600, 180], [14000, 500], [13650, 850],
];
export const CRATER = { x: 15350, y: 1300, r: 430 }; // the lava lake inside the rim (RIM OF FIRE goes round it)
export const STORM = { x: 17250, y: 4150, r: 1250 }; // the thunderstorm the starway hangs over
// rivers, from the hills to the sea
export const RIVERS = [
  { id: 'wash', name: 'the canyon wash', pts: [[-300, 9800], [200, 8600], [700, 7700], [1300, 6900], [1600, 6100], [1750, 5200], [2000, 4300], [2250, 3400], [2475, 2470]] },
  { id: 'gorge', name: 'the mountain river', pts: [[7000, 9800], [7150, 8500], [7350, 7500], [7550, 6700], [7600, 5800], [7700, 4840]] },
  { id: 'lava', name: 'the lava river', lava: true, pts: [[15600, 1050], [15950, 700], [16250, 330]] },
];

// the ground's height (m above the sea) as broad hills: [x, y, height, radius]; a gaussian each, radius about two
// standard deviations. A coarse field for contours on the map and a first guess for free drive, not a terrain
export const TERRAIN = {
  plain: 6,
  hills: [
    [1100, 6500, 230, 2600], [2700, 7700, 250, 1600], // the canyon's plateau and its mesas
    [4300, 7300, 420, 1700], [6000, 7900, 620, 1900], [8600, 8100, 760, 2100], [10500, 8000, 900, 1900], // the ridge, rising east
    [13500, 7500, 1450, 2500], [14750, 6350, 640, 1150], // the summit massif, and the crag of the three knives
    [4400, 4800, 70, 900], [11800, 4700, 120, 1300], // the harbour's foothills; downtown's rise
    [15250, 1300, 640, 1150], [15350, 1300, -380, 430], // the volcano, and its crater
  ],
};
export function heightAt(x, y) {
  let h = TERRAIN.plain;
  for (const [hx, hy, a, r] of TERRAIN.hills) { const s = r / 2, d2 = (x - hx) ** 2 + (y - hy) ** 2; h += a * Math.exp(-d2 / (2 * s * s)); }
  return h;
}

// n points round an ellipse (its middle, its half width and half height)
function ring(x, y, rx, ry, n) { const P = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; P.push([Math.round(x + rx * Math.cos(a)), Math.round(y + ry * Math.sin(a))]); } return P; }
// the districts: the worlds of js/courses/index.js REGIONS, by the same ids. poly: the district's ground (it may take in
// water: the harbour's bay, the island's sea, the sky over the storm); label: where its plate stands on the map; boss:
// the landmark its foe waits at (js/data/foes.js), on that world's last course; landmark: what is drawn there
export const DISTRICTS = [
  { id: 'harbour', poly: [[2600, 2500], [3400, 1850], [4150, 1300], [5000, 850], [6000, 850], [6650, 1200], [6400, 1550], [5900, 1800], [6000, 2700], [5600, 3000], [5600, 3500], [5900, 4200], [5500, 4950], [4500, 5050], [3300, 4500], [2750, 3600]],
    label: [3800, 3380], boss: [5200, 1000], landmark: 'lighthouse', landmarkAt: [6420, 1260], why: 'the docks at the river mouth, where you start' },
  // (the borders between the canyon, the ridge and the summit follow the spurs; the outer edges run on far past the frame,
  // so no edge of a district ever stands along the edge of a screen)
  { id: 'canyon', poly: [[-6000, 3400], [800, 3300], [1700, 3200], [2550, 3250], [2950, 4300], [3150, 5000], [3500, 5700], [3300, 6500], [3600, 7300], [3350, 8100], [3500, 9000], [3400, 14000], [-6000, 14000]],
    label: [1700, 4850], boss: [1650, 7650], landmark: 'arch', landmarkAt: [2300, 8000], why: 'the dry plateau inland, cut by the river' },
  { id: 'mountain', poly: [[3150, 5000], [4500, 5150], [5500, 5100], [6300, 5300], [7300, 5500], [8600, 5600], [9700, 5900], [10450, 6300], [10300, 7000], [10700, 7700], [10500, 8500], [10700, 9200], [10600, 14000], [3400, 14000], [3500, 9000], [3350, 8100], [3600, 7300], [3300, 6500], [3500, 5700]],
    label: [5900, 6300], boss: [9050, 7350], landmark: 'sawmill', landmarkAt: [9700, 7650], why: 'the forest ridge behind the city' },
  { id: 'neon', poly: [[9200, 4950], [9150, 4300], [9550, 3500], [9700, 2700], [10100, 1950], [11000, 1700], [12000, 1900], [12700, 2500], [13150, 3300], [13000, 4300], [12000, 5100], [10800, 5650], [9700, 5650]],
    label: [11650, 4350], boss: [11150, 2850], landmark: 'tower', landmarkAt: [10650, 3350], why: 'downtown, across the bay from the docks' },
  { id: 'summit', poly: [[10450, 6300], [10900, 5800], [12000, 5100], [13000, 4400], [14200, 4100], [15050, 4650], [15550, 5550], [15950, 6750], [16300, 7900], [16700, 9800], [16900, 14000], [10600, 14000], [10700, 9200], [10500, 8500], [10700, 7700], [10300, 7000]],
    label: [12900, 5500], boss: [13700, 6950], landmark: 'observatory', landmarkAt: [13450, 7600], why: 'the high massif behind downtown' },
  // (the island's waters: a ring round it)
  { id: 'caldera', poly: ring(15250, 1300, 2300, 1380, 20),
    label: [13350, 700], boss: [15850, 1650], landmark: 'crater', landmarkAt: [15350, 1300], why: 'the volcano island offshore' },
  // (the sky over the eastern sea round the storm; the skyway leaves the summit's crown into it)
  { id: 'starway', poly: [[15800, 2950], [16800, 2650], [18200, 2750], [19200, 3500], [19500, 5100], [19200, 6700], [18400, 7800], [17300, 8350], [16650, 7800], [16450, 6950], [16100, 5900], [15750, 4800]],
    label: [17250, 6950], boss: [17850, 3500], landmark: 'gate', landmarkAt: [17250, 4150], why: 'the road in the sky over the storm' },
];

// the junctions (where roads meet) and the places
export const NODES = {
  westEnd: [-2500, 2700], provingGate: [1100, 2620], westJn: [1650, 2660], riverBr: [2480, 2720], harbourGate: [3350, 2560],
  docksN: [4800, 3300], bayBrW: [5300, 3150], bayHeadW: [5950, 4950], shop: [7300, 5100], bayHeadE: [8800, 4930],
  waterfront: [9520, 4150], bayBrE: [9650, 3150], downtownS: [10250, 2150], causewayJn: [12450, 2300], islandW: [13780, 1500],
  fwRiver: [2260, 3380], passJn: [6600, 5380], interchange: [10050, 5420], summitJn: [11250, 5200], fwEast: [12950, 3600],
  canyonTop: [-300, 9900], ridgeW: [8500, 7950], crown: [13550, 7560], skyEnd: [17250, 4150], passTop: [7000, 9900],
};
// the roads. pts: node names and [x, y] points along it. A segment's kind other than the road's (bridge, tunnel, sky) is
// marked on the stretch between two points by { from, to, kind } (indices into pts). h: heights along a road where the
// ground's guess is wrong (bridges, the skyway): [index, metres]
export const ROADS = [
  { id: 'coast', name: 'the coast road', kind: 'arterial',
    pts: ['westEnd', 'provingGate', 'westJn', [2320, 2700], 'riverBr', [2640, 2700], 'harbourGate', [4100, 2450], 'docksN', [5050, 4200], 'bayHeadW', [6600, 5080], 'shop', [7600, 5100], [7800, 5080], 'bayHeadE', 'waterfront', [9820, 3300], 'bayBrE', [9880, 2700], 'downtownS', [11300, 2050], 'causewayJn'],
    spans: [{ from: 3, to: 5, kind: 'bridge' }, { from: 13, to: 14, kind: 'bridge' }] },
  { id: 'freeway', name: 'the foothill freeway', kind: 'freeway',
    pts: ['westJn', [2000, 3000], 'fwRiver', [2900, 4050], [3650, 4750], [4650, 5200], [5800, 5280], 'passJn', [7550, 5460], [7850, 5460], [8800, 5470], 'interchange', 'summitJn', [12300, 4550], 'fwEast', [12900, 2850], 'causewayJn'],
    spans: [{ from: 1, to: 3, kind: 'bridge' }, { from: 8, to: 9, kind: 'bridge' }] },
  { id: 'river', name: 'the river road', kind: 'arterial',
    pts: ['fwRiver', [2280, 4300], [2050, 5200], [1900, 6100], [1580, 6950], [1000, 7750], [450, 8650], 'canyonTop'] },
  { id: 'pass', name: 'the pass road', kind: 'arterial',
    pts: ['passJn', [6450, 5950], [6380, 6200], [6460, 6850], [6800, 7200], [7150, 7350], [7700, 7350], [8100, 7600], 'ridgeW', 'passTop'],
    spans: [{ from: 2, to: 3, kind: 'tunnel' }, { from: 5, to: 6, kind: 'bridge' }] },
  { id: 'ridge', name: 'the ridge road', kind: 'arterial',
    pts: ['ridgeW', [9600, 8150], [10800, 8100], [11900, 7900], [12800, 7720], 'crown'] },
  { id: 'summitRd', name: 'the summit road', kind: 'arterial',
    pts: ['summitJn', [11450, 5750], [11950, 6150], [11700, 6450], [12250, 6750], [12750, 7050], [12550, 7300], [13150, 7400], 'crown'] },
  { id: 'baybridge', name: 'the bay bridge', kind: 'arterial', pts: ['docksN', 'bayBrW', 'bayBrE'], spans: [{ from: 1, to: 2, kind: 'bridge' }], h: [[1, 30], [2, 30]] },
  { id: 'causeway', name: 'the causeway', kind: 'arterial', pts: ['causewayJn', [13050, 1900], 'islandW'], spans: [{ from: 0, to: 2, kind: 'bridge' }] },
  { id: 'island', name: 'the island coast road', kind: 'local', loop: true,
    pts: ['islandW', [14250, 2050], [14900, 2250], [15600, 2230], [16200, 2000], [16600, 1550], [16700, 1100], [16450, 600], [15800, 360], [15000, 360], [14300, 600], [13850, 1000]] },
  { id: 'rim', name: 'the crater road', kind: 'local', pts: [[14900, 2250], [15150, 1850], [15300, 1760]] },
  { id: 'skyway', name: 'the starway', kind: 'sky',
    pts: ['crown', [14500, 7920], [15600, 7950], [16650, 7450], [17400, 6650], [17750, 5650], [17650, 4850], [17250, 4550], 'skyEnd'],
    h: [[0, 1460], [2, 1700], [4, 1900], [6, 2000], [8, 2050]] },
];
// the downtown grid: streets every `step` metres at `angle` degrees, inside the Neon City district
export const GRID = { district: 'neon', step: 340, angle: 14, origin: [11000, 3500] };

// the places on the map that are not districts. act: the screen they open (js/ui.js act())
export const PLACES = [
  { id: 'garage', act: 'garage', at: [3250, 2280], label: [3250, 2280], why: 'a dock workshop by the harbour gate: where you start' },
  { id: 'shop', act: 'shop', at: [7300, 5250], label: [7300, 5250], why: 'the showroom on the bay-head boulevard, open from the first minute' },
  { id: 'proving', act: 'proving', at: [900, 2780], label: [900, 2780], lot: [[550, 2600], [1450, 2600], [1450, 3000], [550, 3000]], why: 'the open lot on the flat coast' },
];

// where each course lies: its middle (the middle of its own points' box) at [x, y], turned `rot` degrees anticlockwise
// (seen from above, north up). gate: the road node its way in leaves from
export const COURSES_AT = {
  'drydock-run': { x: 4350, y: 2650, rot: 0, gate: 'harbourGate', where: 'the container yard' },
  'salt-pier': { x: 5450, y: 2280, rot: 180, gate: 'docksN', where: 'out along the pier' },
  'ember-bay': { x: 4600, y: 4300, rot: 0, gate: 'docksN', where: 'off the harbour front into the first pines' },
  'blacktide-market': { x: 5350, y: 1080, rot: 0, gate: 'harbourGate', where: 'the fish market on the breakwater' },
  'red-mesa': { x: 950, y: 3950, rot: 0, gate: 'fwRiver', where: 'under the mesas at the plateau foot' },
  'dust-devil': { x: 2850, y: 5700, rot: 0, gate: 'fwRiver', where: 'up the canyon wall' },
  'scorpion-gulch': { x: 700, y: 6100, rot: 0, gate: 'fwRiver', where: 'the gulch west of the wash' },
  'snakebite-spine': { x: 1650, y: 7500, rot: -25, gate: 'canyonTop', where: 'up the wash itself' },
  'pine-hollow': { x: 4200, y: 6150, rot: 0, gate: 'passJn', where: 'the hollow under the ridge' },
  'cedar-switchbacks': { x: 5550, y: 7650, rot: 0, gate: 'passJn', where: 'the hillside west of the pass' },
  'widowmaker-gorge': { x: 7500, y: 6450, rot: 0, gate: 'passJn', where: 'through the tunnel and over the gorge' },
  'sawblade-drop': { x: 9100, y: 7500, rot: 0, gate: 'ridgeW', where: "along the ridge's teeth by the sawmill" },
  'afterglow-boulevard': { x: 10050, y: 4300, rot: 0, gate: 'waterfront', where: 'the waterfront boulevard' },
  'chrome-district': { x: 12000, y: 3150, rot: 14, gate: 'fwEast', where: 'the blocks east of the plaza' },
  'midnight-interchange': { x: 10500, y: 5150, rot: 0, gate: 'interchange', where: 'where the freeway meets the grid' },
  'feedback-loop': { x: 10900, y: 2850, rot: 14, gate: 'downtownS', where: 'round the plaza' },
  'frostline-pass': { x: 11900, y: 6400, rot: 0, gate: 'summitJn', where: 'up the lower flank past the snow line' },
  'skyline-ridge': { x: 11250, y: 7650, rot: 0, gate: 'ridgeW', where: 'the ridge road above the clouds' },
  'three-knives': { x: 14750, y: 6350, rot: 0, gate: 'crown', where: 'the crag on the seaward shoulder' },
  'cloudbreak-crown': { x: 13550, y: 7650, rot: 90, gate: 'crown', where: 'the top' },
  'cinder-coast': { x: 15050, y: 520, rot: 0, gate: 'islandW', where: 'the black sand of the south shore' },
  'obsidian-steps': { x: 14350, y: 1650, rot: 0, gate: 'islandW', where: "the volcano's west face" },
  'the-furnace': { x: 16150, y: 1650, rot: 0, gate: 'islandW', where: 'the lava tubes and the lake on the east side' },
  'rim-of-fire': { x: 15350, y: 1300, rot: 0, gate: 'islandW', where: 'round the crater' },
  'aurora-ramp': { x: 17450, y: 5900, rot: 0, gate: 'skyEnd', where: 'where the skyway curls down over its own on-ramp' },
  'thunderhead': { x: 16450, y: 4350, rot: 0, gate: 'skyEnd', where: 'twice round the storm' },
  'gravity-optional': { x: 17200, y: 3350, rot: 0, gate: 'skyEnd', where: 'a figure eight in the clouds' },
  'last-exit': { x: 17950, y: 4500, rot: 0, gate: 'skyEnd', where: 'the end of the road' },
};

// a road's points as [x, y] (node names resolved)
export const roadPts = (r) => r.pts.map((p) => (typeof p === 'string' ? NODES[p] : p));

// a course's own points placed in the city: [[x, y], ...] (its middle at its place, turned by rot). c: the course
// (js/courses/index.js COURSES; points [x west, z north, ...])
export function placeCourse(c, at = COURSES_AT[c.id]) {
  if (!at || !c.points) return null;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const p of c.points) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < z0) z0 = p[1]; if (p[1] > z1) z1 = p[1]; }
  const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, a = (at.rot || 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
  return c.points.map((p) => { const e = -(p[0] - mx), n = p[1] - mz; return [at.x + e * ca - n * sa, at.y + e * sa + n * ca]; });
}

// is a point inside a polygon (even-odd)
export function inside(poly, x, y) {
  let a = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) a = !a;
  }
  return a;
}
