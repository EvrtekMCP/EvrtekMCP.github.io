// RING REAPER 0.7.0: THE NEW LOOK (Evrtek 12-03: "Everything can do with a boost. The ship, rings, environments, using
// textures etc."). A revertible toggle, never a replacement: with it off the game draws exactly as 0.6.4 did.
//   ?gfx=old (or #gfx-old) starts on 0.6.4's look, ?gfx=new on the new one; otherwise the player's last choice, new by
//   default. GRAPHICS on the pause screen and in Options flips it live, and so does G on a keyboard (when G is not one
//   of the player's own keys). Nothing reloads.
// What this module owns:
//  - the switch (GFX.on, GFX.set, GFX.toggle, GFX.listen) and the device's starting tier (GFX.desk: it started high);
//  - one patch on every lit material (MeshStandard, MeshPhysical, MeshLambert) and every MeshBasic, made once at boot.
//    The added shader code sits behind a uniform branch (gfxOn), so with the look off every pixel is computed as before
//    and flipping it costs no recompile. Lit materials get a fresnel rim in the look's sky colour and, on a desktop,
//    a triplanar surface detail (tone, roughness, a bump) that fades out past 90 m; materials that ask for it (the
//    Wake's hull: userData.gfxPanel) get hull panels on top. Glowing (MeshBasic) materials that ask (userData.gfxGlow)
//    burn brighter, so the bloom catches them;
//  - the surface textures: a grime detail drawn here on a canvas, and Kalakar's set (art/gfx-v2/manifest.json) for the
//    Wake's hull, the rings, the engine flares, the skies and galaxy 1's plating, each with a drawn stand-in;
//  - the tone curve both paths share (post2.js on the high tier, three's CustomToneMapping below it);
//  - each galaxy's grade (the sky layers, the fog's hue, the rim and the post's colour).
// 0.7.1: the rest of her set. Her surfaces on the bosses, the enemies, the obstacles, galaxy 2's reef and galaxy 3's steel
// (gfxsurf.js says which material wears which; the patch below draws them, box-projected, on a desktop), her core plasma
// on four bosses' cores, and her sprites: the weak-point marks (boss.js), the pickups' glows, the gravity well's glow and
// the four particle sprites (fx.js). Still one uniform branch: the switch costs no recompile.
import * as THREE from '../vendor/three/three.module.min.js?v=0.8.1';
import { param } from './params.js?v=0.8.1';
import { store, rng } from './util.js?v=0.8.1';
import { SU, SURF, setOf, WHITE1 } from './gfxsurf.js?v=0.8.1';

const KEY = 'rr-gfx';
const fromUrl = param('gfx');
const urlOn = fromUrl === 'old' ? false : fromUrl === 'new' ? true : null;
const saved = store(KEY);

export const GFX = {
  on: urlOn !== null ? urlOn : saved === 'old' ? false : true,
  desk: false,          // the device started on the high tier: the new look runs through post2.js on every tier
  detail: false,        // the triplanar surface detail is compiled in (a desktop)
  art: { manifest: null, loaded: [], failed: [], source: 'procedural' },
  listeners: [],
  set(on, save = true) {
    on = !!on; if (on === this.on) return;
    this.on = on; U.gfxOn.value = on ? 1 : 0;
    if (save) store(KEY, on ? 'new' : 'old');
    for (const f of this.listeners) f(on);
  },
  toggle() { this.set(!this.on); },
  listen(f) { this.listeners.push(f); },
};

// ---- the uniforms every patched material shares (one object each, so a change reaches every program at once)
export const U = {
  gfxOn: { value: GFX.on ? 1 : 0 },
  gfxDet: { value: 0 },                          // the surface detail on (the high tier, the look on)
  gfxRimCol: { value: new THREE.Color(0x8090c0) },
  gfxRimK: { value: 0.16 },
  gfxDetail: { value: null },                    // packed: r height, g tone, b roughness
  gfxPanel: { value: null },                     // the same packing, hull panels
  gfxTime: { value: 0 },
  // Kalakar's (art/gfx-v2): the Wake's hull set, box-projected (albedo, normal, ORM, emissive), and galaxy 1's plating
  // (a drop-in for textures.js hull()). Each is used only once its whole set has loaded (gfxShipArt, gfxHullArt).
  gfxShipArt: { value: 0 }, gfxShipA: { value: null }, gfxShipN: { value: null }, gfxShipO: { value: null }, gfxShipE: { value: null },
  gfxHullArt: { value: 0 }, gfxHullMap: { value: null }, gfxHullEm: { value: null },
  // 0.7.1: her core plasma (extra/shared/core-plasma.png), on the cores that ask (models.js buildModel's plasma)
  gfxPlasmaOn: { value: 0 }, gfxPlasma: { value: null }, gfxPlasmaTile: { value: 1 / 3 }, gfxPlasmaLift: { value: 1.43 },
};

// ---- each galaxy's grade. sky: the nebula layer's style (post2 and sky2 read it); fogHue: how far the fog's hue leans
// toward the look's own gas (its brightness is kept, so what reads in the haze still reads); rim: the rim's strength;
// lift/gain: the desktop's colour grade, on the sRGB picture (lift 0.01 is under 3 levels of 255), gentle.
export const GRADE = {
  1: { fogHue: 0.22, rim: 0.16, lift: [0.006, 0.0, 0.016], gain: [1.0, 0.985, 1.02], neb: { warp: 1.25, ridge: 0.55, stretch: 1.0, scale: 1.6, bright: 1.0, knots: 0.6 } },
  2: { fogHue: 0.18, rim: 0.14, lift: [0.0, 0.012, 0.01], gain: [0.99, 1.02, 1.0], neb: { warp: 1.6, ridge: 0.25, stretch: 0.8, scale: 1.25, bright: 0.95, knots: 1.0 } },
  3: { fogHue: 0.14, rim: 0.17, lift: [0.01, 0.006, 0.018], gain: [1.0, 0.99, 1.025], neb: { warp: 0.8, ridge: 0.8, stretch: 3.2, scale: 1.9, bright: 0.9, knots: 0.3 } },
};
export const gradeOf = (g) => GRADE[g] || GRADE[1];

// ---- the tone curve: ACES (Narkowicz's fit) on the brightest channel, so a colour keeps its hue (the colour code: red
// hurts, gold collects, cyan comes home), blended 35 % toward plain per-channel ACES so the hottest glows still go white.
export const TONE_GLSL = `
vec3 gfxAces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
vec3 gfxTone(vec3 c) {
  c = max(c, vec3(0.0));
  float m = max(c.r, max(c.g, c.b));
  vec3 hue = m > 1e-5 ? c * (gfxAces(vec3(m)).r / m) : c;
  return mix(hue, gfxAces(c), 0.35);
}`;
export const EXPOSURE = 0.92;
// three's own tone mapping (the tiers that draw straight to the screen) runs the same curve
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
  'vec3 CustomToneMapping( vec3 color ) { return color; }',
  TONE_GLSL + '\nvec3 CustomToneMapping( vec3 color ) { return gfxTone( color * toneMappingExposure ); }');

// ---- the material patch
const LIT_V_DECL = `varying vec3 vGfxP;
varying vec3 vGfxN;
#ifdef GFX_SURF
varying vec3 vGfxM;
varying float vGfxS;
#endif
`;
const LIT_V_BODY = `#include <begin_vertex>
{
  mat3 gfxM = mat3( modelMatrix );
  #ifdef USE_INSTANCING
  gfxM = gfxM * mat3( instanceMatrix );
  #endif
  vGfxP = transformed * vec3( length( gfxM[0] ), length( gfxM[1] ), length( gfxM[2] ) );
  vGfxN = objectNormal;
  #ifdef GFX_SURF
  vGfxM = transformed; vGfxS = length( gfxM[0] );
  #endif
}`;
const LIT_F_DECL = `uniform float gfxOn;
uniform float gfxDet;
uniform vec3 gfxRimCol;
uniform float gfxRimK;
uniform float gfxRimMul;
#ifdef GFX_HULL
uniform float gfxHullArt;
uniform sampler2D gfxHullMap;
uniform sampler2D gfxHullEm;
#endif
#ifdef GFX_DETAIL
uniform sampler2D gfxDetail;
uniform float gfxPanelK;
#ifdef GFX_PANEL
uniform sampler2D gfxPanel;
uniform float gfxShipArt;
uniform sampler2D gfxShipA;
uniform sampler2D gfxShipN;
uniform sampler2D gfxShipO;
uniform sampler2D gfxShipE;
uniform float gfxTile;
uniform float gfxRough0;
#endif
varying vec3 vGfxP;
varying vec3 vGfxN;
#ifdef GFX_SURF
// 0.7.1, Kalakar's surface for this material (gfxsurf.js): a detail that multiplies over its colour (lifted back to it),
// lights, and for the main set's galaxy surfaces a normal map and an ORM; in the model's own units or in metres
uniform float gfxSurfOn;
uniform sampler2D gfxSurfD;
uniform sampler2D gfxSurfE;
uniform sampler2D gfxSurfN;
uniform sampler2D gfxSurfO;
uniform float gfxSurfTile;
uniform float gfxSurfLift;
uniform float gfxSurfWorld;
uniform float gfxSurfMaps;
uniform float gfxSurfNK;
uniform float gfxSurfBump;
uniform vec3 gfxSurfEC;
uniform float gfxSurfEDiff;
uniform float gfxSurfGraft;
uniform vec3 gfxSurfC0;
uniform float gfxSurfMetal;
uniform float gfxSurfRough;
varying vec3 vGfxM;
varying float vGfxS;
#endif
vec4 gfxTri( sampler2D t, vec3 p, vec3 w, float s ) {
  return texture2D( t, p.zy * s ) * w.x + texture2D( t, p.xz * s ) * w.y + texture2D( t, p.xy * s ) * w.z;
}
#endif
`;
// after <color_fragment>: sample once, tint the base colour
const LIT_F_COLOR = `#include <color_fragment>
float gfxK = 0.0;
vec4 gfxD = vec4( 0.5, 0.5, 0.5, 0.0 );
vec3 gfxW = vec3( 0.0, 0.0, 1.0 );
vec3 gfxSO = vec3( 1.0, 0.5, 0.5 );
float gfxSK = 0.0;
vec3 gfxSQ = vec3( 0.0 );
vec3 gfxSD = vec3( 1.0 );
#ifdef GFX_DETAIL
if ( gfxOn * gfxDet > 0.5 ) {
  gfxK = 1.0 - smoothstep( 20.0, 70.0, length( vViewPosition ) );
  gfxW = pow( abs( normalize( vGfxN ) ), vec3( 4.0 ) ); gfxW /= ( gfxW.x + gfxW.y + gfxW.z + 1e-5 );
  #ifdef GFX_SURF
  // galaxy 2's graft: a model that has left the colour it was made in (freed: silver) wears nothing
  if ( gfxSurfOn > 0.5 ) gfxSK = gfxSurfGraft > 0.5 ? 1.0 - step( 0.004, distance( diffuse, gfxSurfC0 ) ) : 1.0;
  if ( gfxSK > 0.5 ) {
    gfxSQ = mix( vGfxM, vGfxP, gfxSurfWorld ) * gfxSurfTile;
    gfxSD = gfxTri( gfxSurfD, gfxSQ, gfxW, 1.0 ).rgb;
    diffuseColor.rgb *= gfxSD * gfxSurfLift;
    if ( gfxSurfMaps > 0.5 ) gfxSO = gfxTri( gfxSurfO, gfxSQ, gfxW, 1.0 ).rgb;
  } else {
  #endif
  #ifdef GFX_PANEL
  if ( gfxShipArt > 0.5 ) {
    // Kalakar's hull plates (DIRECTION.md): neutral albedo multiplied over the part's colour, lifted by 1.33 to land on it
    vec3 gfxQ = vGfxP * gfxTile;
    gfxSO = gfxTri( gfxShipO, gfxQ, gfxW, 1.0 ).rgb;
    diffuseColor.rgb *= mix( vec3( 1.0 ), gfxTri( gfxShipA, gfxQ, gfxW, 1.0 ).rgb * 1.33, gfxK );
  } else {
    gfxD = mix( mix( gfxTri( gfxDetail, vGfxP, gfxW, 0.085 ), gfxTri( gfxDetail, vGfxP.yzx + 7.3, gfxW.yzx, 0.29 ), 0.4 ), gfxTri( gfxPanel, vGfxP, gfxW, 0.3 ), gfxPanelK );
  }
  #else
  gfxD = mix( gfxTri( gfxDetail, vGfxP, gfxW, 0.085 ), gfxTri( gfxDetail, vGfxP.yzx + 7.3, gfxW.yzx, 0.29 ), 0.4 );
  #endif
  diffuseColor.rgb *= mix( 1.0, 0.7 + 0.6 * gfxD.g, gfxK * 0.8 );
  #ifdef GFX_SURF
  }
  #endif
}
#endif`;
// after <map_fragment>: galaxy 1's plating in place of the drawn hull (its colour is in the map: colour #ffffff)
const LIT_F_MAP = `#include <map_fragment>
#ifdef GFX_HULL
if ( gfxOn * gfxHullArt > 0.5 ) diffuseColor.rgb = texture2D( gfxHullMap, vMapUv ).rgb;
#endif`;
// after <emissivemap_fragment>: the hull's lights (the plating's own, or the Wake's strips and pin lamps)
const LIT_F_EMIT = `#include <emissivemap_fragment>
#if defined( GFX_HULL ) && defined( USE_EMISSIVEMAP )
if ( gfxOn * gfxHullArt > 0.5 ) totalEmissiveRadiance = emissive * texture2D( gfxHullEm, vEmissiveMapUv ).rgb;
#endif
#if defined( GFX_DETAIL ) && defined( GFX_PANEL )
if ( gfxOn * gfxDet * gfxShipArt > 0.5 ) totalEmissiveRadiance += gfxTri( gfxShipE, vGfxP * gfxTile, gfxW, 1.0 ).rgb * ( 1.6 * gfxK );
#endif
#ifdef GFX_SURF
if ( gfxSK > 0.5 ) totalEmissiveRadiance += gfxTri( gfxSurfE, gfxSQ, gfxW, 1.0 ).rgb * mix( gfxSurfEC, gfxSurfEC * diffuse, gfxSurfEDiff );
#endif`;
// after <aomap_fragment>: the plates' occlusion, on the light that comes from everywhere (aoMapIntensity 0.8)
const LIT_F_AO = `#include <aomap_fragment>
#if defined( GFX_DETAIL ) && defined( GFX_PANEL )
if ( gfxOn * gfxDet * gfxShipArt > 0.5 ) { float gfxAo = mix( 1.0, gfxSO.r, 0.8 * gfxK ); reflectedLight.indirectDiffuse *= gfxAo; reflectedLight.indirectSpecular *= gfxAo; }
#endif
#ifdef GFX_SURF
if ( gfxSK * gfxSurfMaps > 0.5 ) { float gfxAo2 = mix( 1.0, gfxSO.r, 0.8 ); reflectedLight.indirectDiffuse *= gfxAo2; reflectedLight.indirectSpecular *= gfxAo2; }
#endif`;
const LIT_F_ROUGH = `#include <roughnessmap_fragment>
#ifdef GFX_DETAIL
if ( gfxOn * gfxDet > 0.5 ) roughnessFactor = clamp( roughnessFactor * mix( 1.0, 0.55 + 0.9 * gfxD.b, gfxK ), 0.05, 1.0 );
#ifdef GFX_PANEL
if ( gfxOn * gfxDet * gfxShipArt > 0.5 ) roughnessFactor = clamp( mix( roughnessFactor, gfxRough0 * gfxSO.g, gfxK ), 0.05, 1.0 );
#endif
#endif
#ifdef GFX_SURF
if ( gfxSK * gfxSurfMaps > 0.5 && gfxSurfRough >= 0.0 ) roughnessFactor = clamp( gfxSurfRough * gfxSO.g, 0.05, 1.0 );
#endif`;
const LIT_F_METAL = `#include <metalnessmap_fragment>
#ifdef GFX_SURF
if ( gfxSK > 0.5 && gfxSurfMetal >= 0.0 ) metalnessFactor = gfxSurfMetal;
#endif`;
// after <normal_fragment_maps>: a bump from the detail's height (three's perturbNormalArb, fed by screen derivatives,
// which are taken outside any per-pixel branch)
const LIT_F_NORMAL = `#include <normal_fragment_maps>
vec3 gfxNRim = normal;
#ifdef GFX_DETAIL
if ( gfxOn * gfxDet > 0.5 ) {
  vec3 gfxSx = normalize( dFdx( - vViewPosition ) ), gfxSy = normalize( dFdy( - vViewPosition ) );
  vec2 gfxH = vec2( dFdx( gfxD.r ), dFdy( gfxD.r ) ) * gfxK * ( 0.45 + 0.9 * gfxPanelK );
  vec3 gfxR1 = cross( gfxSy, normal ), gfxR2 = cross( normal, gfxSx );
  float gfxDt = dot( gfxSx, gfxR1 ) * faceDirection;
  normal = normalize( abs( gfxDt ) * normal - sign( gfxDt ) * ( gfxH.x * gfxR1 + gfxH.y * gfxR2 ) );
}
#ifdef GFX_PANEL
if ( gfxOn * gfxDet * gfxShipArt > 0.5 ) {
  // Kalakar's normal map, box-projected: each plane's slopes (GL, green up; normalScale 0.6) times how far that plane's
  // coordinates move per pixel give the height's screen gradient, which bends the flat-shaded normal as a bump would
  vec3 gfxQ = vGfxP * gfxTile, gfxPx = dFdx( vGfxP ), gfxPy = dFdy( vGfxP );
  vec3 gfxNx = texture2D( gfxShipN, gfxQ.zy ).xyz * 2.0 - 1.0, gfxNy = texture2D( gfxShipN, gfxQ.xz ).xyz * 2.0 - 1.0, gfxNz = texture2D( gfxShipN, gfxQ.xy ).xyz * 2.0 - 1.0;
  vec2 gfxGx = - gfxNx.xy / max( gfxNx.z, 0.3 ), gfxGy = - gfxNy.xy / max( gfxNy.z, 0.3 ), gfxGz = - gfxNz.xy / max( gfxNz.z, 0.3 );
  vec2 gfxHs = vec2( gfxW.x * dot( gfxGx, gfxPx.zy ) + gfxW.y * dot( gfxGy, gfxPx.xz ) + gfxW.z * dot( gfxGz, gfxPx.xy ),
                     gfxW.x * dot( gfxGx, gfxPy.zy ) + gfxW.y * dot( gfxGy, gfxPy.xz ) + gfxW.z * dot( gfxGz, gfxPy.xy ) ) * ( 0.6 * gfxK );
  vec3 gfxVx = dFdx( - vViewPosition ), gfxVy = dFdy( - vViewPosition );
  vec3 gfxS1 = cross( gfxVy, normal ), gfxS2 = cross( normal, gfxVx );
  float gfxDs = dot( gfxVx, gfxS1 ) * faceDirection;
  normal = normalize( abs( gfxDs ) * normal - sign( gfxDs ) * ( gfxHs.x * gfxS1 + gfxHs.y * gfxS2 ) );
}
#endif
#endif
// 0.7.3: the rim reads the face before her surface's relief, or every crack catches the rim light (a lit net on the rocks)
gfxNRim = normal;
#ifdef GFX_SURF
if ( gfxSK > 0.5 ) {
  // her surface's relief, as a bump that keeps flat shading: the main set's normal map (box-projected, as the Wake's), or
  // the detail itself as a height (darker = lower), gfxSurfBump of a tile deep
  vec2 gfxHs2;
  vec3 gfxPx2 = dFdx( vGfxP ), gfxPy2 = dFdy( vGfxP );
  if ( gfxSurfMaps > 0.5 ) {
    vec3 gfxNx2 = texture2D( gfxSurfN, gfxSQ.zy ).xyz * 2.0 - 1.0, gfxNy2 = texture2D( gfxSurfN, gfxSQ.xz ).xyz * 2.0 - 1.0, gfxNz2 = texture2D( gfxSurfN, gfxSQ.xy ).xyz * 2.0 - 1.0;
    vec2 gfxGx2 = - gfxNx2.xy / max( gfxNx2.z, 0.3 ), gfxGy2 = - gfxNy2.xy / max( gfxNy2.z, 0.3 ), gfxGz2 = - gfxNz2.xy / max( gfxNz2.z, 0.3 );
    gfxHs2 = vec2( gfxW.x * dot( gfxGx2, gfxPx2.zy ) + gfxW.y * dot( gfxGy2, gfxPx2.xz ) + gfxW.z * dot( gfxGz2, gfxPx2.xy ),
                   gfxW.x * dot( gfxGx2, gfxPy2.zy ) + gfxW.y * dot( gfxGy2, gfxPy2.xz ) + gfxW.z * dot( gfxGz2, gfxPy2.xy ) ) * gfxSurfNK;
  } else {
    // (it fades out with distance as the grime does, by 70 m: further off, a pixel spans many of her cells and the
    // slope of the height between pixels is only noise)
    float gfxHh = dot( gfxSD, vec3( 0.3333 ) ) * gfxSurfBump * mix( vGfxS, 1.0, gfxSurfWorld ) / gfxSurfTile * gfxK;
    gfxHs2 = vec2( dFdx( gfxHh ), dFdy( gfxHh ) );
  }
  vec3 gfxVx2 = dFdx( - vViewPosition ), gfxVy2 = dFdy( - vViewPosition );
  vec3 gfxT1 = cross( gfxVy2, normal ), gfxT2 = cross( normal, gfxVx2 );
  float gfxDt2 = dot( gfxVx2, gfxT1 ) * faceDirection;
  normal = normalize( abs( gfxDt2 ) * normal - sign( gfxDt2 ) * ( gfxHs2.x * gfxT1 + gfxHs2.y * gfxT2 ) );
}
#endif`;
// before <opaque_fragment>: the rim (edges facing away catch the sky's light), and the panel seams' shade
const LIT_F_OUT = `if ( gfxOn > 0.5 ) {
  float gfxF = 1.0 - saturate( dot( gfxNRim, normalize( vViewPosition ) ) );
  gfxF *= gfxF; gfxF *= gfxF;
  outgoingLight += gfxRimCol * ( gfxRimK * gfxRimMul * gfxF );
  #ifdef GFX_DETAIL
  outgoingLight *= mix( 1.0, 0.62 + 0.38 * smoothstep( 0.05, 0.4, gfxD.r ), gfxK * gfxPanelK * gfxDet );
  #endif
}
#include <opaque_fragment>`;
const BASIC_F_DECL = `uniform float gfxOn;
uniform float gfxGlow;
#ifdef GFX_PLASMA
uniform float gfxDet;
uniform float gfxPlasmaOn;
uniform sampler2D gfxPlasma;
uniform float gfxPlasmaTile;
uniform float gfxPlasmaLift;
uniform float gfxTime;
varying vec3 vGfxM;
varying vec3 vGfxN;
#endif
`;
const BASIC_F_OUT = `if ( gfxOn > 0.5 ) outgoingLight *= gfxGlow;
#include <opaque_fragment>`;
// 0.7.1: her core plasma on a glowing core (models.js buildModel's plasma), box-projected and drifting slowly; it
// multiplies over the core's own colour, lifted back to it (a desktop, the new look)
const BASIC_V_DECL = `#ifdef GFX_PLASMA
varying vec3 vGfxM;
varying vec3 vGfxN;
#endif
`;
const BASIC_V_BODY = `#include <begin_vertex>
#ifdef GFX_PLASMA
vGfxM = transformed; vGfxN = normal;
#endif`;
const BASIC_F_COLOR = `#include <color_fragment>
#ifdef GFX_PLASMA
if ( gfxOn * gfxDet * gfxPlasmaOn > 0.5 ) {
  vec3 gfxW = pow( abs( normalize( vGfxN ) ), vec3( 4.0 ) ); gfxW /= ( gfxW.x + gfxW.y + gfxW.z + 1e-5 );
  vec3 gfxQ = vGfxM * gfxPlasmaTile + gfxTime * vec3( 0.031, 0.047, 0.023 );
  vec3 gfxPl = texture2D( gfxPlasma, gfxQ.zy ).rgb * gfxW.x + texture2D( gfxPlasma, gfxQ.xz ).rgb * gfxW.y + texture2D( gfxPlasma, gfxQ.xy ).rgb * gfxW.z;
  diffuseColor.rgb *= gfxPl * gfxPlasmaLift;
}
#endif`;

function patchLit(shader) {
  const ud = this.userData || {};
  shader.uniforms.gfxOn = U.gfxOn; shader.uniforms.gfxDet = U.gfxDet;
  shader.uniforms.gfxRimCol = U.gfxRimCol; shader.uniforms.gfxRimK = U.gfxRimK;
  shader.uniforms.gfxRimMul = { value: ud.gfxRim ?? 1 };
  const hull = isHull(this), panel = GFX.detail && !!ud.gfxPanel, surf = GFX.detail && ud.gfxSurf && SU[ud.gfxSurf];
  const det = (GFX.detail ? '#define GFX_DETAIL\n' : '') + (panel ? '#define GFX_PANEL\n' : '') + (hull ? '#define GFX_HULL\n' : '') + (surf ? '#define GFX_SURF\n' : '');
  // 0.7.1: her surface's uniforms are its own (shared by all that wear it); the colour this material was made in is its own
  if (surf) { Object.assign(shader.uniforms, surf); shader.uniforms.gfxSurfC0 = { value: new THREE.Color(ud.gfxSurfC0 ?? 0xffffff) }; }
  if (hull) { shader.uniforms.gfxHullArt = U.gfxHullArt; shader.uniforms.gfxHullMap = U.gfxHullMap; shader.uniforms.gfxHullEm = U.gfxHullEm; }
  if (panel) {
    for (const k of ['gfxPanel', 'gfxShipArt', 'gfxShipA', 'gfxShipN', 'gfxShipO', 'gfxShipE']) shader.uniforms[k] = U[k];
    shader.uniforms.gfxTile = { value: ud.gfxTile ?? 0.4 }; shader.uniforms.gfxRough0 = { value: ud.gfxRough0 ?? 1 };
  }
  if (GFX.detail) {
    shader.uniforms.gfxDetail = U.gfxDetail;
    shader.uniforms.gfxPanelK = { value: ud.gfxPanel ?? 0 };
    shader.vertexShader = det + shader.vertexShader.replace('#include <common>', '#include <common>\n' + LIT_V_DECL).replace('#include <begin_vertex>', LIT_V_BODY);
  }
  shader.fragmentShader = det + shader.fragmentShader
    .replace('#include <common>', '#include <common>\n' + LIT_F_DECL)
    .replace('#include <color_fragment>', LIT_F_COLOR)
    .replace('#include <map_fragment>', LIT_F_MAP)
    .replace('#include <emissivemap_fragment>', LIT_F_EMIT)
    .replace('#include <aomap_fragment>', LIT_F_AO)
    .replace('#include <roughnessmap_fragment>', LIT_F_ROUGH)
    .replace('#include <metalnessmap_fragment>', LIT_F_METAL)
    .replace('#include <normal_fragment_maps>', LIT_F_NORMAL)
    .replace('#include <opaque_fragment>', LIT_F_OUT);
}
function patchBasic(shader) {
  const ud = this.userData || {};
  shader.uniforms.gfxOn = U.gfxOn; shader.uniforms.gfxGlow = { value: ud.gfxGlow ?? 1 };
  const pl = isPlasma(this), def = pl ? '#define GFX_PLASMA\n' : '';
  if (pl) {
    for (const k of ['gfxDet', 'gfxPlasmaOn', 'gfxPlasma', 'gfxPlasmaTile', 'gfxPlasmaLift', 'gfxTime']) shader.uniforms[k] = U[k];
    shader.vertexShader = def + shader.vertexShader.replace('#include <common>', '#include <common>\n' + BASIC_V_DECL).replace('#include <begin_vertex>', BASIC_V_BODY);
  }
  shader.fragmentShader = def + shader.fragmentShader.replace('#include <common>', '#include <common>\n' + BASIC_F_DECL).replace('#include <color_fragment>', BASIC_F_COLOR).replace('#include <opaque_fragment>', BASIC_F_OUT);
}
const isPlasma = (m) => GFX.detail && !!(m.userData && m.userData.gfxPlasma);
// textures.js hull() tags its drawing (userData.gfxHull): a material that wears it can wear Kalakar's plating instead
const isHull = (m) => !!(m.map && m.map.userData && m.map.userData.gfxHull);
// once, before any material compiles. A material that brings its own onBeforeCompile (level 4's surface) keeps it.
export function install(tier) {
  GFX.desk = tier >= 2;
  // 0.7.3 (Evrtek played 0.7.2 on his phone: "no change to the asteroids"): the surfaces on the mid tier too, so phones
  // wear them and a desktop that steps down to mid keeps them; only the low tier (the frame-rate floor) goes without
  GFX.detail = tier >= 1;
  // the program cache keys on this text, so the two variants (with and without the detail) never share a program
  const key = GFX.detail ? 'gfx070-detail' : 'gfx070';
  // (a material's own variant, the Wake's panels or the hull plating, is part of its key: those programs carry more)
  const litKey = function () { return key + (GFX.detail && this.userData && this.userData.gfxPanel ? '-panel' : '') + (isHull(this) ? '-hull' : '') + (GFX.detail && this.userData && this.userData.gfxSurf ? '-surf' : ''); };
  for (const C of [THREE.MeshStandardMaterial, THREE.MeshLambertMaterial]) { C.prototype.onBeforeCompile = patchLit; C.prototype.customProgramCacheKey = litKey; }
  THREE.MeshBasicMaterial.prototype.onBeforeCompile = patchBasic;
  THREE.MeshBasicMaterial.prototype.customProgramCacheKey = function () { return key + '-b' + (isPlasma(this) ? '-plasma' : ''); };
  makeSurfaces();
  setTier(tier);
}
export function setTier(tier) { U.gfxDet.value = GFX.on && GFX.detail && tier >= 1 ? 1 : 0; GFX.tier = tier; }
GFX.listen(() => setTier(GFX.tier ?? 2));

// ---- the surfaces drawn here (the fallback for Kalakar's): tileable 256 px, packed r height, g tone, b roughness
function canvas(n) { const c = document.createElement('canvas'); c.width = c.height = n; return c; }
function dataTex(c) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4;
  return t;
}
// periodic value noise (wraps at `per` cells), fBm of it
function noise2(per, seed) {
  const R = rng(seed), g = new Float32Array(per * per); for (let i = 0; i < g.length; i++) g[i] = R();
  const at = (x, y) => g[((y % per + per) % per) * per + ((x % per + per) % per)];
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}
function fbm(N, oct, base, seed) {
  const ns = []; for (let o = 0; o < oct; o++) ns.push(noise2(base << o, seed + o * 17));
  const out = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let s = 0, a = 0.5, tot = 0;
    for (let o = 0; o < oct; o++) { const f = (base << o) / N; s += ns[o](x * f, y * f) * a; tot += a; a *= 0.5; }
    out[y * N + x] = s / tot;
  }
  return out;
}
function grime() {
  const N = 256, c = canvas(N), g = c.getContext('2d'), img = g.createImageData(N, N), d = img.data;
  const f = fbm(N, 5, 4, 71), f2 = fbm(N, 4, 8, 133), R = rng(9);
  const scr = new Float32Array(N * N);
  // scratches: short straight strokes, wrapped
  for (let i = 0; i < 90; i++) {
    let x = R() * N, y = R() * N; const a = R() * Math.PI, L = 6 + R() * 30, k = 0.25 + R() * 0.5;
    for (let s = 0; s < L; s++) { const xi = ((Math.round(x) % N) + N) % N, yi = ((Math.round(y) % N) + N) % N; scr[yi * N + xi] = Math.max(scr[yi * N + xi], k); x += Math.cos(a); y += Math.sin(a); }
  }
  for (let i = 0; i < N * N; i++) {
    const h = 0.5 + (f[i] - 0.5) * 0.9 - scr[i] * 0.25, tone = 0.5 + (f2[i] - 0.5) * 1.1 + scr[i] * 0.2, rough = 0.5 + (f[i] - 0.5) * 0.8 - scr[i] * 0.3;
    d[i * 4] = clamp255(h); d[i * 4 + 1] = clamp255(tone); d[i * 4 + 2] = clamp255(rough); d[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}
function panels() {
  const N = 256, c = canvas(N), g = c.getContext('2d'), img = g.createImageData(N, N), d = img.data, R = rng(23);
  const H = new Float32Array(N * N).fill(1), T = new Float32Array(N * N).fill(0.5), Ro = new Float32Array(N * N).fill(0.5);
  // a grid split into irregular plates: 4 columns of 64, each cut into rows of 32-96
  const plates = [];
  for (let cx = 0; cx < 4; cx++) { let y = 0; const off = R.int(0, 3) * 16; while (y < N) { const h = [32, 48, 64, 96][R.int(0, 3)]; plates.push([cx * 64, (y + off) % N, 64, Math.min(h, N - y)]); y += h; } }
  const n = fbm(N, 4, 8, 301);
  for (const [px, py, pw, ph] of plates) {
    const tone = 0.42 + R() * 0.16, rough = 0.35 + R() * 0.3;
    for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
      const X = (px + x) % N, Y = (py + y) % N, i = Y * N + X;
      const e = Math.min(x, y, pw - 1 - x, ph - 1 - y); // distance to the plate's edge, px
      H[i] = e < 2 ? 0.0 : e < 5 ? (e - 2) / 3 : 1.0;
      T[i] = tone + (n[i] - 0.5) * 0.14 - (e < 3 ? 0.16 : 0);
      Ro[i] = rough + (n[i] - 0.5) * 0.2 + (e < 3 ? 0.25 : 0);
    }
    // rivets along the long edges
    for (let k = 6; k < ph - 4; k += 10) for (const xx of [4, pw - 5]) { const X = (px + xx) % N, Y = (py + k) % N; H[Y * N + X] = 0.75; T[Y * N + X] += 0.12; }
  }
  for (let i = 0; i < N * N; i++) { d[i * 4] = clamp255(H[i]); d[i * 4 + 1] = clamp255(T[i]); d[i * 4 + 2] = clamp255(Ro[i]); d[i * 4 + 3] = 255; }
  g.putImageData(img, 0, 0);
  return c;
}
const clamp255 = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
function makeSurfaces() {
  // the phone tiers never sample them (no GFX_DETAIL): a 1 px stand-in keeps the uniforms valid and costs nothing
  const one = dataTex(canvas(1));
  for (const k of ['gfxShipA', 'gfxShipN', 'gfxShipO', 'gfxShipE', 'gfxHullMap', 'gfxHullEm', 'gfxPlasma']) U[k].value = one;
  if (!GFX.detail) { U.gfxDetail.value = U.gfxPanel.value = one; return; }
  U.gfxDetail.value = dataTex(grime()); U.gfxPanel.value = dataTex(panels());
}

// ---- Kalakar's textures (art/gfx-v2/, her manifest.json and DIRECTION.md). Each file is matched by its `purpose`:
//   ship.albedo / .normal / .roughness (ORM) / .emissive   the Wake's hull, box-projected (a desktop: the patch above)
//   ship.engine.flare                                      the two engine flames (shipfx.js; not in GREED, which is amber)
//   ring.emissive, ring.noise                              the rings' energy band and its shimmer (ringfx.js)
//   galaxyN.sky.mask, galaxyN.sky.stars                    every look's sky, composed from its galaxy's mask (sky2.js)
//   galaxy1.surface.albedo / .emissive                     the derelict's plating, in place of textures.js hull()
//   galaxy2.surface.*, galaxy3.surface.*                   0.7.1: galaxy 2's reef and galaxy 3's steel (gfxsurf.js)
//   particle.soft / .spark / .puff / .shock                0.7.1: the particles' sprites (fx.js)
// 0.7.1, and her extra/ set (extra/manifest.json), by the same rule:
//   <set>.detail, <set>.emissive                           a boss's, a family's or an obstacle's surface (gfxsurf.js)
//   boss.<name>.weakpoint                                  that boss's weak-point mark (boss.js)
//   pickup.*.glow, pickup.gate.film, obstacle.gravity-well.glow   the pickups' and the well's sprites (GFX.sprite)
//   shared.core.plasma                                     the glowing cores that ask for it (models.js buildModel)
// Not loaded, and not shipped (tools/stage.js): the three home-key skies (gN-sky.jpg: nothing in the game shows a galaxy's
// home key) and galaxy 1's plating normal and ORM (the plating is a mapped material: a map added on the switch would
// recompile it). Anything missing or failing keeps the drawn stand-in, so the game is whole either way.
// Colour maps load sRGB, data maps linear, as her manifests say; the sky's stars load raw, because her recipe adds them
// to the composed picture in its own (sRGB) values.
export const ART = { ring: null, ringNoise: null, flare: null, mask: {}, stars: {}, weak: {}, sprite: {}, particle: {} };
const PURPOSE = {
  'ship.albedo': ['gfxShipA', true, 'detail'], 'ship.normal': ['gfxShipN', false, 'detail'], 'ship.roughness': ['gfxShipO', false, 'detail'], 'ship.emissive': ['gfxShipE', true, 'detail'],
  'ship.engine.flare': ['flare', true, 'all'], 'ring.emissive': ['ring', true, 'all'], 'ring.noise': ['ringNoise', false, 'all'],
  'galaxy1.surface.albedo': ['gfxHullMap', true, 'all'], 'galaxy1.surface.emissive': ['gfxHullEm', true, 'all'],
  'shared.core.plasma': ['gfxPlasma', true, 'detail'],
};
for (const g of [1, 2, 3]) { PURPOSE['galaxy' + g + '.sky.mask'] = ['mask' + g, false, 'sky']; PURPOSE['galaxy' + g + '.sky.stars'] = ['stars' + g, false, 'sky']; }
for (const k of ['soft', 'spark', 'puff', 'shock']) PURPOSE['particle.' + k] = ['particle:' + k, true, 'sky'];
// a surface set's maps: [set, which] (d detail or albedo, e lights, n normal, o ORM)
const SURF_MAP = {};
for (const id of Object.keys(SURF)) {
  const set = setOf(id);
  if (/^galaxy\d\.surface$/.test(set)) { for (const [w, k] of [['albedo', 'd'], ['emissive', 'e'], ['normal', 'n'], ['roughness', 'o']]) SURF_MAP[set + '.' + w] = [set, k]; }
  else { SURF_MAP[set + '.detail'] = [set, 'd']; SURF_MAP[set + '.emissive'] = [set, 'e']; }
}
const SURF_DATA = { n: true, o: true };   // the linear (data) maps
// what a purpose is for: [where it goes, sRGB?, who fetches it ('detail': a desktop; 'sky': above the low tier; 'all')]
function purposeOf(e) {
  const p = e.purpose;
  if (PURPOSE[p]) return PURPOSE[p];
  if (SURF_MAP[p]) return ['surf:' + p, !SURF_DATA[SURF_MAP[p][1]], 'detail'];
  let m = /^boss\.(.+)\.weakpoint$/.exec(p); if (m) return ['weak:' + m[1], true, 'sky'];
  if (/^pickup\..+\.(glow|film)$/.test(p) || p === 'obstacle.gravity-well.glow') return ['sprite:' + p, true, 'sky'];
  return null;
}
// ART_MANIFEST: while false the page asks for nothing (no 404 at boot) and the drawn textures stand.
export const ART_MANIFEST = true;
async function manifestAt(url) {
  try { const r = await fetch(url, { cache: 'no-cache' }); if (r.ok) { const m = await r.json(); if (m && Array.isArray(m.files)) return m; } } catch (e) { /* none */ }
  return null;
}
export async function loadArt(version, renderer, tier) {
  const base = 'art/gfx-v2/';
  if (!ART_MANIFEST) return GFX.art;
  const [m, x] = await Promise.all([manifestAt(base + 'manifest.json?v=' + version), manifestAt(base + 'extra/manifest.json?v=' + version)]);
  if (!m && !x) return GFX.art;
  if (m) GFX.art.manifest = { set: m.set, version: m.version, date: m.date, artist: m.artist };
  if (x) GFX.art.extra = { set: x.set, version: x.version, date: x.date, artist: x.artist };
  const loader = new THREE.TextureLoader(), pending = {}, surf = {}, tiles = {};
  const files = (m ? m.files : []).concat(x ? x.files : []);
  const jobs = files.map((e) => {
    const P = purposeOf(e);
    if (!P) { GFX.art.skipped = (GFX.art.skipped || []).concat(e.purpose); return null; }
    const [slot, srgb, need] = P;
    // what a device does not draw, it does not fetch: the surfaces on a desktop, the skies and sprites above the low tier
    if ((need === 'detail' && !GFX.detail) || (need === 'sky' && !(tier > 0))) return null;
    const url = base + String(e.path).replace(/^.*art\/gfx-v2\//, '') + '?v=' + version;
    // a set's tile size and lift, gathered from its files (its lights repeat the tile but carry no lift: never let them
    // blank the detail's)
    if (e.tilePerUnits || e.colorLift) { const k = e.purpose.replace(/\.(detail|emissive)$/, ''), q = (tiles[k] ||= {}); if (e.tilePerUnits) q.tile = e.tilePerUnits; if (e.colorLift) q.lift = e.colorLift; }
    return loader.loadAsync(url).then((t) => {
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      // (0.7.0's slots as they were; 0.7.1's sprites clamp at their edges)
      const sprite = /^(weak|sprite|particle):/.test(slot);
      t.wrapS = sprite ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.wrapT = sprite || /sky/.test(e.purpose) ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
      t.anisotropy = 4;
      if (/^galaxy\d\.sky/.test(e.purpose)) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
      if (slot.startsWith('mask')) ART.mask[+slot.slice(4)] = t; else if (slot.startsWith('stars')) ART.stars[+slot.slice(5)] = t;
      else if (slot.startsWith('surf:')) { const [set, k] = SURF_MAP[e.purpose]; (surf[set] ||= {})[k] = t; }
      else if (slot.startsWith('weak:')) ART.weak[slot.slice(5)] = t;
      else if (slot.startsWith('sprite:')) ART.sprite[slot.slice(7)] = t;
      else if (slot.startsWith('particle:')) ART.particle[slot.slice(9)] = t;
      else if (slot in U) pending[slot] = t;
      else ART[slot] = t;
      if (renderer) renderer.initTexture(t);
      GFX.art.loaded.push(e.purpose);
    }, () => { GFX.art.failed.push(e.purpose); });
  }).filter(Boolean);
  await Promise.all(jobs);
  // a set goes in whole or not at all (half a hull set would mismatch its seams and its lights)
  const P = pending;
  if (P.gfxShipA && P.gfxShipN && P.gfxShipO && P.gfxShipE) { for (const k of ['gfxShipA', 'gfxShipN', 'gfxShipO', 'gfxShipE']) U[k].value = P[k]; U.gfxShipArt.value = 1; }
  if (P.gfxHullMap && P.gfxHullEm) { U.gfxHullMap.value = P.gfxHullMap; U.gfxHullEm.value = P.gfxHullEm; U.gfxHullArt.value = 1; }
  if (P.gfxPlasma) { U.gfxPlasma.value = P.gfxPlasma; U.gfxPlasmaOn.value = 1; const t = tiles['shared.core.plasma']; if (t) { U.gfxPlasmaTile.value = 1 / t.tile; U.gfxPlasmaLift.value = t.lift; } }
  // 0.7.1: each surface whose set came in whole (detail and lights; the galaxies' four maps) switches on, with her tile
  // size and lift from the manifest unless gfxsurf.js gives its own
  GFX.art.surfaces = [];
  for (const [id, s] of Object.entries(SURF)) {
    const set = setOf(id), got = surf[set], full = /^galaxy\d\.surface$/.test(set), u = SU[id];
    if (!got || !got.d || !got.e || (full && !(got.n && got.o))) continue;
    u.gfxSurfD.value = got.d; u.gfxSurfE.value = got.e;
    if (full) { u.gfxSurfN.value = got.n; u.gfxSurfO.value = got.o; u.gfxSurfMaps.value = 1; }
    const t = tiles[set] || {};
    if (!s.tile && t.tile) u.gfxSurfTile.value = 1 / t.tile;
    u.gfxSurfLift.value = s.lift || t.lift || 1;
    u.gfxSurfOn.value = 1; GFX.art.surfaces.push(id);
  }
  // the particles' four sprites, as one atlas (fx.js draws every particle from it in the new look)
  if (ART.particle.soft && ART.particle.spark && ART.particle.puff && ART.particle.shock) ART.atlas = atlasOf([ART.particle.soft, ART.particle.spark, ART.particle.puff, ART.particle.shock], renderer);
  if (GFX.art.loaded.length) GFX.art.source = 'kalakar';
  for (const f of artListeners) f();
  return GFX.art;
}
const artListeners = [];
export const onArt = (f) => artListeners.push(f);
// four square sprites (white, the shape in alpha) side by side in a 2 x 2 atlas of 256 px cells, each drawn 8 px in from
// its cell's edge so no mip level blends one into the next. Order: soft, spark, puff, shock (fx.js SPR).
function atlasOf(texs, renderer) {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N * 2;
  const g = c.getContext('2d');
  texs.forEach((t, i) => { const x = (i % 2) * N, y = Math.floor(i / 2) * N; g.drawImage(t.image, x + 8, y + 8, N - 16, N - 16); });
  const a = new THREE.CanvasTexture(c); a.colorSpace = THREE.SRGBColorSpace; a.premultiplyAlpha = false;
  if (renderer) renderer.initTexture(a);
  return a;
}
// a sprite of hers in the new look, the given texture otherwise (a kind's per-frame call: no allocation)
GFX.sprite = (purpose, fallback) => (GFX.on && ART.sprite[purpose]) || fallback;
