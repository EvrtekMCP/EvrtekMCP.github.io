
import { course } from './route.js?v=1.4.2-smooth1';
export const EMBER_BAY = course({
id: 'ember-bay', name: 'EMBER BAY PASS', region: 'harbour', difficulty: 21,
road: 2,
blurb: 'Off the harbour front and up through the pines to one hairpin. Link the S on the way back down.',
dressing: 'harbour-pass',
at: { x: 230, z: 0, heading: -90, y: 0.6 },
route: 'w6.6 o5 S440* L70:48 k1 L70:48 g4.5 S142 L62:84 S90 R54:96 S94 g2 L38:168 g-5 S86 R60:50 S22 L60:44 S22 R60:66 S92 L74:90 g-3 S110* k0 L60:90',
startOffset: 381,
zones: { padIn: 8, padOut: 12, minLen: 34, zoneHalf: 3.2, sweetHalf: 1.25 },
stars: [11500, 33000, 61000], degenerate: 116000, cams: [124, 177],
sun: [-0.62, 0.105, -0.78],
seaLevel: -1.6,
});

