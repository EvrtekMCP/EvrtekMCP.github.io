
import { course } from './route.js?v=1.4.2-smooth1';
export const DRYDOCK = course({
id: 'drydock-run', name: 'DRYDOCK RUN', region: 'harbour', difficulty: 10, scenery: 'harbour', startOffset: 75,
blurb: 'Wide lanes between the container stacks and room to run wide. Learn to link here, before anyone is watching.',
route: 'w7.6 o6 S260* R50:90 S160* R70:50 L60:50 S90 R40:90 S140 R38:90 S60 L60:45 R50:45 S220 R60:?',
zones: { zoneHalf: 3.4, sweetHalf: 1.4 },
stars: [8500, 24000, 43000], degenerate: 78000, cams: [117, 108, 137],
});
export const SALT_PIER = course({
id: 'salt-pier', name: 'SALT PIER CIRCUIT', region: 'harbour', difficulty: 15, scenery: 'harbour',
blurb: 'Out along the pier and back round two hairpins. Tighter than it looks, and the water is right there.',
road: 2, startOffset: 55,
route: 'w7.0 o5 S280* L45:88 S84 R45:64 S8 L45:64 S86 L45:88 S86 R38:150 S38 L38:154 S100 L46:90 S100* o6 R60:32 S34 L60:32 o5 S120* L46:?',
zones: { zoneHalf: 3.3, sweetHalf: 1.3, padIn: 7, padOut: 11 },
pierX: 322,
stars: [9500, 28000, 52000], degenerate: 96000, cams: [115, 132],
});
export const BLACKTIDE = course({
id: 'blacktide-market', name: 'BLACKTIDE MARKET', region: 'harbour', difficulty: 24, scenery: 'harbour', startOffset: -105,
blurb: 'Through the fish stalls, round the breakwater, back before the ice melts. Mama runs this place. Wipe your feet.',
path: 'w6.4 o4 0,340,46 -120,340,50 -200,262,48 -285,345,48 -370,262,50 -610,262,66 -610,60,66 -370,60,46 -250,-40,48 0,-40,52',
zones: { zoneHalf: 3.15, sweetHalf: 1.25, padIn: 8, padOut: 12 },
pierX: 430,
stars: [13500, 39000, 74000], degenerate: 138000, cams: [123, 123, 131],
duel: { grid: [[-9, -2.2], [-17, 2.2]] },
});

