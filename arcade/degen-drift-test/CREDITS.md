# CREDITS

**DEGEN DRIFT** ("Grip is for quitters."), a drift game by **REIMERTEK STUDIOS**: twelve cars in three classes, twenty-eight courses in seven worlds, and seven foes to race for slips, each in a car of its own.

**Design:** Evrtek's idea and rulings, among them:
- drift the course for points, star tiers all the way to DEGENERATE;
- the zone scoring: a zone on every corner, a sweet spot, linking zones for the multiplier, walls wiping the chain;
- fictional cars and tracks, upgrades and tuning, earned by play only;
- car damage that costs money to repair, never so much that a player gets stuck;
- WASD and a handbrake on computers; a phone held sideways with three throttles to try: a slider, "more thumb", and plain gas and brake.

Dirigent planned the full game, the cars and the economy. Indaga researched what phones report about touch pressure.

**Build:** Fundi. Every line of game code is original.

**Key art, app icon and share image:** painted by **Portero**, commissioned by Evrtek (the studio's outside hand, Exchange job 001, 2026-11-15). Made with built-in image generation from the studio's brief; the provenance record is `art/incoming/portero-001-key-art/MANIFEST.md`.

**Car designs:** **Portero**, commissioned by Evrtek (the studio's outside hand, Exchange job 002, 2026-11-16): a turnaround sheet for each of the six cars, side, front, rear, top and three-quarter. Made with built-in image generation from the studio's brief; the provenance record is `art/incoming/portero-002-car-turnarounds/MANIFEST.md`. The cars in the game are built in code from his sheets. The six cars added on 2026-11-28 (TENGU, BRAWLER, MAULER, WARLORD, STAHL, KAISER) are designed in house, without sheets.

**The seven foes:** painted by **Portero**, commissioned by Evrtek (Exchange jobs 003 and 004, 2026-12-01), in palettes taken from Kalakar's title cards: `glitch-hero.webp`, `glitch-portrait.webp`, `halo-hero.webp`, `halo-portrait.webp`, `lava-lamp-larry-hero.webp`, `lava-lamp-larry-portrait.webp`, `mama-tsunami-hero.webp`, `mama-tsunami-portrait.webp`, `sidewinder-hero.webp`, `sidewinder-portrait.webp`, `the-degenerate-hero.webp`, `the-degenerate-portrait.webp`, `timber-hero.webp`, `timber-portrait.webp`. Made with built-in image generation; resized and compressed by the studio.

**Art:** drawn in code by Fundi:
- the DEGEN DRIFT wordmark and its letterforms (`art/wordmark.svg`; `art/wordmark-glow.svg`, 12-22, is the same drawing with room round it for its glow);
- the DEGENERATE badge, the stars and the part illustrations;
- the six cars, KESTREL, VANTA, HALBERD, ORBIT, SPECTRE and ZENITH, modelled in code from Portero's designs (their shapes measured off his sheets);
- the six cars added on 2026-11-28, TENGU, BRAWLER, MAULER, WARLORD, STAHL and KAISER, designed and modelled in code, and their side badges, stand-ins drawn with Kalakar's own car-badge code until she redraws them;
- the twenty-eight courses, their seven worlds and the scenery, with the roadside kit (the cranes, forklifts, pumpjacks, windpumps and the rest);
- the seven foes as they stand in the game (MAMA TSUNAMI, SIDEWINDER, TIMBER, GLITCH, HALO, LAVA LAMP LARRY and THE DEGENERATE: their figures drawn by `js/duel/foeart.js`, stand-ins until their art is painted; their names, titles and lines lettered by Kalakar's `js/duel/foetype.js`, drawn shape by shape with no font and no image file), the pink slip, and their seven one-off cars' paint, stripes and plates (2026-12-01);
- the CALDERA and STARWAY crests and splashes (`crest-caldera.svg`, `crest-starway.svg`, `splash-caldera.svg`, `splash-starway.svg`), four crew tags (`tag-mama-tsunami.svg`, `tag-glitch.svg`, `tag-lava-lamp-larry.svg`, `tag-the-degenerate.svg`) and the stamps `stamp-slips.svg` and `stamp-champion.svg`, stand-ins drawn with `tools/art/worlds.mjs` after Kalakar's own (2026-12-01).

**Photo textures:** eighteen sets (brick, stone, plaster, concrete, iron, asphalt, rock, cliff, bark, forest floor, leaves, gravel, snow) from **Poly Haven** (polyhaven.com), CC0, resized: `aerial_rocks_02-diff.webp`, `aerial_rocks_02-nor.webp`, `aerial_rocks_02-rough.webp`, `asphalt_02-diff.webp`, `asphalt_02-nor.webp`, `asphalt_02-rough.webp`, `bark_brown_02-diff.webp`, `bark_brown_02-nor.webp`, `bark_brown_02-rough.webp`, `beige_wall_001-diff.webp`, `beige_wall_001-nor.webp`, `beige_wall_001-rough.webp`, `cliff_side-diff.webp`, `cliff_side-nor.webp`, `cliff_side-rough.webp`, `concrete_layers_02-diff.webp`, `concrete_layers_02-nor.webp`, `concrete_layers_02-rough.webp`, `concrete_wall_003-diff.webp`, `concrete_wall_003-nor.webp`, `concrete_wall_003-rough.webp`, `corrugated_iron-diff.webp`, `corrugated_iron-nor.webp`, `corrugated_iron-rough.webp`, `factory_wall-diff.webp`, `factory_wall-nor.webp`, `factory_wall-rough.webp`, `forest_ground_04-diff.webp`, `forest_ground_04-nor.webp`, `forest_ground_04-rough.webp`, `forest_leaves_02-diff.webp`, `forest_leaves_02-nor.webp`, `forest_leaves_02-rough.webp`, `gravel_floor_02-diff.webp`, `gravel_floor_02-nor.webp`, `gravel_floor_02-rough.webp`, `medieval_blocks_03-diff.webp`, `medieval_blocks_03-nor.webp`, `medieval_blocks_03-rough.webp`, `pine_bark-diff.webp`, `pine_bark-nor.webp`, `pine_bark-rough.webp`, `red_brick_03-diff.webp`, `red_brick_03-nor.webp`, `red_brick_03-rough.webp`, `rock_boulder_dry-diff.webp`, `rock_boulder_dry-nor.webp`, `rock_boulder_dry-rough.webp`, `rock_face_03-diff.webp`, `rock_face_03-nor.webp`, `rock_face_03-rough.webp`, `snow_02-diff.webp`, `snow_02-nor.webp`, `snow_02-rough.webp`.

**Levels art:** drawn in code by **Kalakar** (REIMERTEK STUDIOS), 2026-11-27, approved by Dirigent for Evrtek: the emblems (XP, level, under- and over-level, in range, star, DEGENERATE, first clear, lock, new car, new part, level-up and its burst, share), the eleven rank badges, the five region crests and their unlock splashes, the six car badges (lit and locked), the three rival crew tags, the results stamps, CLOUDBREAK CROWN's title card and the share card art. Her sources are in `art/incoming/kalakar-emblems-1127/` and `art/incoming/kalakar-art-1127/`; the rank badges are drawn by her code, ported into `js/ranks.js`.

**Class art:** drawn in code by **Kalakar** (REIMERTEK STUDIOS), 2026-11-28: the TUNER, MUSCLE and EURO class badges and chips (drawn by `js/classbadges.js`) and the PICK YOUR RIDE header. Her sources are in `art/incoming/kalakar-classes-1128/`.

Textures are drawn at load time; the other image files are Portero's (the key art, icons and share image) and the wordmark.

**Sound:** built by Fundi (the sound set in `audio/`; a small placeholder synthesized in the browser remains only as a fallback):
- every car's engine under Settings > Engine sound: New (the default) is synthesized in real time, in house: a combustion model built from each engine's firing pulses and exhaust pipes (after the method of Baldan et al., "Physically informed car engine sound synthesis for virtual and augmented environments", 2015; no code taken), with the tires' squeal in three layers. Its small recorded layer is whole takes: the turbo's blow-off and compressor flutter, generated with **ElevenLabs** sound effects (`eleven_text_to_sound_v2`), 2026-11-18, and the KESTREL set's squeal loops and two exhaust bangs;
- the KESTREL's engine and tires under Engine sound: Recorded are recordings: its engine at four rev bands on and off the throttle, its blow-off valve and exhaust pops, and the tire squeal, chirps, road roar, gravel and kerb, generated with **ElevenLabs** sound effects (`eleven_text_to_sound_v2`), 2026-11-17, and used as whole takes (cut and looped only), crossfaded and pitched by the revs as the game plays;
- the other cars, and every car under Engine sound: Classic (every engine, the turbos, blow-off valves and flutter, overrun pops, the rev limiter, the tires, kerbs, gravel, road), and the wind for all of them, are synthesized in real time, in house, from the numbers in `audio/car-sounds.js`;
- the recorded effects (wall hits, nitrous, the gearbox clunk, interface sounds, the countdown, the star and DEGENERATE fanfares) were generated with **ElevenLabs** sound effects (`eleven_text_to_sound_v2`), 2026-11-15; the level-up sting with **ElevenLabs** sound effects (`eleven_text_to_sound_v3`), 2026-11-27, one of four takes (`audio-src/levelup-1127/takes.json`); the speed camera's shutter and flash with **ElevenLabs** sound effects (`eleven_text_to_sound_v3`), 2026-12-01, one of nine takes (`tools/sound/camera-1201.mjs`);
- the countdown's voice (three, two, one, go) is **Adam**, an **ElevenLabs** text-to-speech voice, chosen by Evrtek, 2026-11-28, with a small hall reverb;
- the music, nineteen original instrumental tracks, was generated with **ElevenLabs Eleven Music** (`music_v2_5`), 2026-11-15 (the results track), 2026-11-26 (seven race tracks, two menu tracks and "Sunrise Phonk" on CLOUDBREAK CROWN, all picked by Evrtek) and 2026-12-01 (the eight duel tracks, "Piston Heart", "Chrome Teeth", "Black Voltage", "Pink Slip", "Redline Cathedral", "Machine Grudge", "Static Crown" and "Last Light", all eight kept by Evrtek), and is used as whole takes, edited only where each one loops (on bar lines);
- every request (prompt, length, file) is in `audio-src/generation-log.jsonl`, the music requests in `audio-src/requests/` and `audio-src/music-1126/requests/`, the duel tracks' in `audio-src/music-1201/generation-log.jsonl`.

## What this folder holds

- **Code:** the game's own ES modules (`js/`) and one third-party library, vendored and pinned: **three.js r170** (`vendor/three/three.module.min.js`), © 2010-2024 three.js authors, MIT licence (`vendor/three/LICENSE`).
- **Images:** Kalakar's levels art, SVG (WebP for the boss card and the share card backgrounds): `art/regions/` `crest-canyon.svg`, `crest-harbour.svg`, `crest-mountain.svg`, `crest-neon.svg`, `crest-summit.svg`, `splash-canyon.svg`, `splash-harbour.svg`, `splash-mountain.svg`, `splash-neon.svg`, `splash-summit.svg`, `back-harbour.svg`, `back-canyon.svg`, `back-mountain.svg`, `back-neon.svg`, `back-summit.svg`, `back-caldera.svg`, `back-starway.svg` (drawn by `tools/art/backs.mjs`); `art/cars/` `car-halberd-locked.svg`, `car-halberd.svg`, `car-kestrel-locked.svg`, `car-kestrel.svg`, `car-orbit-locked.svg`, `car-orbit.svg`, `car-spectre-locked.svg`, `car-spectre.svg`, `car-vanta-locked.svg`, `car-vanta.svg`, `car-zenith-locked.svg`, `car-zenith.svg`, and the stand-ins for the six cars added on 2026-11-28, drawn by Fundi with her code (`tools/art/carbadges.mjs`): `car-brawler-locked.svg`, `car-brawler.svg`, `car-kaiser-locked.svg`, `car-kaiser.svg`, `car-mauler-locked.svg`, `car-mauler.svg`, `car-stahl-locked.svg`, `car-stahl.svg`, `car-tengu-locked.svg`, `car-tengu.svg`, `car-warlord-locked.svg`, `car-warlord.svg`; `art/pick/` `pick-your-ride.svg` (her class art, 2026-11-28); `art/rivals/` `tag-halo.svg`, `tag-sidewinder.svg`, `tag-timber.svg`; `art/stamps/` `stamp-boss-down.svg`, `stamp-degenerate.svg`, `stamp-duel-won.svg`, `stamp-first-clear.svg`, `stamp-new-best.svg`, `stamp-star.svg`, `stamp-stars-1.svg`, `stamp-stars-2.svg`, `stamp-stars-3.svg`; `art/boss/` `boss-cloudbreak-crown-1280.webp`, `boss-cloudbreak-crown-1920.webp`; `art/share/` `share-1080x1920.webp`, `share-1200x630.webp` (the emblems and rank badges are drawn by `js/emblems.js` and `js/ranks.js`); Portero's key art as WebP (`art/key-art-1920.webp`, `art/key-art-1280.webp`), icons (`icon-64.png`, `icon-180.png`, `icon-512.png`) and share image (`og-degen-drift.jpg`), all made from his delivery (the Christmas share image, `og-degen-drift-xmas.jpg`, is his picture with the season drawn on by Dirigent in code, `js/xmasart.js`, 12-10); the wordmark `art/wordmark.svg`, drawn in house.
- **Images:** Kalakar's tip pictures, SVG, 2026-11-27, approved by Dirigent for Evrtek: `art/tips/` `cap.svg`, `damage.svg`, `garage.svg`, `ghost.svg`, `hold.svg`, `link.svg`, `outside.svg`, `ppedals.svg`, `pstick.svg`, `pways.svg`, `stars.svg`, `start-key.svg`, `start.svg`, `sweet.svg`, `switch.svg`, `zone.svg`.
- **Type:** whatever fonts the device already has. No font files.
- **Sound:** `audio/`: the sound module and its synthesis (code), 28 recorded effects, the four words of the countdown, the KESTREL's 16 recorded engine and tire takes (`audio/rec/kestrel/`), the combustion engine's two turbo takes (`audio/rec/synth2/`) and nineteen music tracks (Ogg Opus, with AAC copies for Safari; the music streams in short chunks). The WAV masters stay in `audio-src/` and do not ship.
- **No external requests and no analytics.** The game loads nothing from outside its own folder.
- **Saved data:** progress and settings stay in this browser's local storage.

## Reference

- **Mulberry32** (Tommy Ettinger, public domain): the seeded random-number generator that places the scenery.

## Trademark note

DEGEN DRIFT is an original game. Its cars, courses, names and art are its own. The cars are fictional, with no real make and no badges. It is not affiliated with, sponsored by or endorsed by any carmaker or any publisher of any game it may remind you of.

© Evrtek. All original code.
