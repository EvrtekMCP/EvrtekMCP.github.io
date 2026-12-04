// DRIFTLINE region 3, Mountain pass: forested switchbacks at blue hour, with tunnels (k2) and gorge bridges (k3).
import { course } from './route.js?v=1.2.8';

export const PINE_HOLLOW = course({
  id: 'pine-hollow', name: 'PINE HOLLOW', region: 'mountain', difficulty: 45, scenery: 'mountain',
  blurb: 'Pines, a tunnel, then two hairpins dropping into the hollow. Keep it sideways in the dark.',
  route: 'w5.7 o1.2 S160* g3 L50:40 R50:40 S60 L40:90 S50* k2 S160 k0 g-3 L30:90 S60 R35:60 L35:60 S50 g5 L26:180 S50 R26:180 S60 L40:90 S60 g-2 R45:50 L45:50 S80 C45:40',
  zones: { zoneHalf: 2.8, sweetHalf: 1.05 },
  stars: [21000, 49000, 90000], degenerate: 163000, cams: [148], // 11-28 (ruling 42): tools/starlines.mjs (the clean lap in a stock starter and in the level build); his play retunes them
});

export const CEDAR = course({
  id: 'cedar-switchbacks', name: 'CEDAR SWITCHBACKS', region: 'mountain', difficulty: 51, scenery: 'mountain',
  blurb: 'Four hairpins stacked up the hill and a bridge over the gorge. Then pin it all the way home.',
  route: 'w5.25 o0.5 S150* g2 R60:90 S80* g8 R22:180 S70 L22:180 S70 R22:180 S70 L22:180 S60 g1 R40:90 k3 S120 k0 g-6 S40 R50:90 S60 g-4 L45:50 R45:50 S60 C35:40',
  zones: { zoneHalf: 2.7, sweetHalf: 1.0 },
  stars: [19000, 45000, 82000], degenerate: 150000, cams: [160, 138, 132], // 11-28 (ruling 42): tools/starlines.mjs (the clean lap in a stock starter and in the level build); his play retunes them
});

export const WIDOWMAKER = course({
  id: 'widowmaker-gorge', name: 'WIDOWMAKER GORGE', region: 'mountain', difficulty: 58, scenery: 'mountain',
  blurb: 'A tunnel, a bridge over the gorge, switchbacks in between and zero runoff. It earned the name.',
  route: 'w5.3 o0 S170* g4 L70:40 R60:40 S40 L45:90 S40* k2 S140 k0 g-5 R30:70 L30:70 S40 L35:90 S50 L40:60 R40:120 L40:60 S40 g6 L22:175 S60 R22:175 S50 L40:90 k3 S110 k0 g-6 R50:60 L30:60 S80 C35:40',
  zones: { zoneHalf: 2.6, sweetHalf: 1.0 },
  stars: [25000, 58000, 106000], degenerate: 197000, cams: [155], // 11-28 (ruling 42): tools/starlines.mjs (the clean lap in a stock starter and in the level build); his play retunes them
});

// 12-01 (ruling 55): the mountain's last map, and TIMBER's: a long tunnel up, the saw's teeth along the ridge, a bridge down
export const SAWBLADE = course({
  id: 'sawblade-drop', name: 'SAWBLADE DROP', region: 'mountain', difficulty: 61, scenery: 'mountain', startOffset: -110,
  blurb: 'Up through the tunnel, down the teeth. Six of them, back to back, then a bridge. Timber cut this road himself.',
  path: 'w5.2 o0.2 230,-80,38,30 k2 230,90,60 k0 230,250,40,42 165,310,30 110,222,24 60,310,24 10,222,24 -40,310,24 -90,222,26 -140,310,30,22 -250,300,36 k3 -250,130,40 k0 -150,60,40,6 -190,-80,36,10',
  zones: { zoneHalf: 2.55, sweetHalf: 0.98 },
  stars: [21000, 50000, 91000], degenerate: 169000, cams: [149, 145], // tools/starlines.mjs (the clean lap in a stock starter and in the level build); his play retunes them
  duel: { grid: [[-9, -1.8], [-17, 1.8]] },
});
