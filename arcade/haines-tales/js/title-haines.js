'use strict';
// HAINES, LARGE, for the title's picture: 230 px from sole to cap at his true size (draw him 1:1, never blown up). The painter is design/art/title-haines.js.
// ox/oy is the middle of his soles, the same in every frame: sprDraw(c, 'title.haines', frame, x, groundY).
//   title.haines         he stands and breathes: 8 frames, 5 a second
//   title.haines.glint   the same breath, frame for frame, with a glint running over his glasses: play it instead of every fourth or fifth breath
//   title.haines.sip     he drinks (10, once). Frames 4 to 6 may be held longer
//   title.haines.look    he looks over his shoulder and back (10, once). Frames 4 to 7 may be held longer
//   title.haines.wave    he tips his cap with the letters (10, once). Frames 5 and 6 may be held longer
//   title.haines.walk    he walks to the right: 8 frames; the ground (or he) moves 14 px in each, at 10 a second that is 140 px a second
// sip, look and wave begin and end in frame 0 of title.haines.
if (typeof sprAdd === 'function') sprAdd([
  { sheet: 'title-haines.png', clip: 'title.haines',       x: 0, y: 0,    w: 192, h: 256, frames: 8,  fps: 5,  loop: true,  ox: 96, oy: 254 },
  { sheet: 'title-haines.png', clip: 'title.haines.sip',   x: 0, y: 256,  w: 192, h: 256, frames: 10, fps: 7,  loop: false, ox: 96, oy: 254 },
  { sheet: 'title-haines.png', clip: 'title.haines.look',  x: 0, y: 512,  w: 192, h: 256, frames: 10, fps: 8,  loop: false, ox: 96, oy: 254 },
  { sheet: 'title-haines.png', clip: 'title.haines.wave',  x: 0, y: 768,  w: 192, h: 256, frames: 10, fps: 9,  loop: false, ox: 96, oy: 254 },
  { sheet: 'title-haines.png', clip: 'title.haines.walk',  x: 0, y: 1024, w: 192, h: 256, frames: 8,  fps: 10, loop: true,  ox: 96, oy: 254 },
  { sheet: 'title-haines.png', clip: 'title.haines.glint', x: 0, y: 1280, w: 192, h: 256, frames: 8,  fps: 5,  loop: false, ox: 96, oy: 254 }
]);
