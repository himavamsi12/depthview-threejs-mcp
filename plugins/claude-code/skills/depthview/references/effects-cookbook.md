# Effects cookbook: from what was asked for to how it is built

How a senior creative developer answers "can it have…". For each request: the technique, the
ready effect to start from where there is one, and what to change. Every ready effect is live
in one call (`add_effect { kind: "shader", preset }`), tuned by its uniforms (`set_effect`),
read as source (`get_effect_code`) and written out as a React Three Fiber component or a
three.js module (`format: "r3f" | "three"`). They are starting points: read the GLSL, change
it, send it back with `set_effect { vertex, fragment }`.

Work the same way every time: **add, look (`take_screenshot`), tune one thing, look again,
measure (`get_performance`), write the file.** Never hand over a shader you have not seen
running.

## The request, and where to start

| Asked for                                       | Technique                                                                | Start from                                                      |
| ----------------------------------------------- | ------------------------------------------------------------------------ | --------------------------------------------------------------- |
| A chrome or mercury blob, "liquid metal"        | Sphere tracing a noise-displaced sphere; a studio reflected in it        | `liquid-metal`                                                  |
| Blobs that merge, a lava lamp, "gooey"          | Sphere tracing with a smooth union of spheres                            | `metaballs`                                                     |
| A flowing gradient background ("like Stripe")   | Domain-warped noise mixing three or four colours, with grain             | `gradient-mesh` (four colours), `backdrop` (three)              |
| A portal, a vortex, a wormhole                  | Polar coordinates, the angle twisted by the radius, noise read along it  | `portal`                                                        |
| Something appears or burns away                 | Noise against a threshold, `discard`, a bright edge                      | `dissolve` (drive `uProgress`), or `patch_shader` on the model  |
| Fire, a flame, a torch                          | Upward-scrolling noise shaped by a teardrop mask                         | `flame`; many flames or smoke with it: `smoke` kind, `fire`     |
| Light through water on a floor or wall          | Summed rotated wave fields, raised to a power                            | `caustics` (lay the plane on the surface)                       |
| A soap bubble, oil on water, "holographic foil" | A cosine palette indexed by the view angle and a drifting thickness      | `iridescent`                                                    |
| A sun, a star, lava, a plasma ball              | Two noise layers moving against each other, limb darkening, a corona rim | `star`                                                          |
| Space, a galaxy sky, a nebula                   | Layered warped noise for gas, a hashed grid for stars                    | `nebula` behind; `galaxy` and `stars` (particles) in front      |
| A neon or "synthwave" grid, a blueprint floor   | Lines measured in screen pixels with `fwidth`, a halo, a scroll          | `grid` (rotate the plane flat)                                  |
| A hotspot, a ping, a ripple on a map            | Rings that grow from the centre and fade                                 | `ring-pulse`                                                    |
| A cartoon or cel-shaded look                    | The light ramp cut into steps, an ink line where the surface turns away  | `toon`, then the same maths in `patch_shader` on the real model |
| Lightning, an energy arc between two points     | The distance to a line that noise pushes off its path, redrawn in jumps  | `electric`                                                      |
| A field of dots that waves, "data landscape"    | Sprites snapped to a grid, lifted by summed sines                        | `point-wave`                                                    |
| A sci-fi scan, a hologram, a force field        | Fresnel rim, scan lines, a hexagon pattern                               | `hologram`, `shield`                                            |
| Water, a pond, a pool                           | Scrolling normals, fresnel between a deep colour and the sky             | `water`                                                         |
| Northern lights                                 | A curtain plane, banded noise, additive                                  | `aurora`                                                        |
| A beam of light with dust in it                 | A cone with a soft falloff and streaks                                   | `light-shaft`                                                   |
| Dust, snow, rain, embers, fireflies             | Sprites drifting through a wrapping box                                  | `particles` kind                                                |
| Particles that form a shape, then another       | Sprites flowing between target positions                                 | `swarm` (drive `uShape`); your own targets: see below           |
| Clouds, fog, mist you can fly through           | A ray-marched volume in a box                                            | `clouds`, `fog` kinds (the `volumetrics` guide)                 |

Not on the list: read "Building one that is not here", and the `transitions` guide, which
takes any effect or transition apart into a mask, two states, an edge and a driver.

## Effects on the user's own model

A ready effect is its own object. To put a look **on a model that is already there**, patch
the model's material so it keeps its lighting, shadows and reflections (`patch_shader`; the
`shaders` guide lists the anchors):

| Wanted on the model             | Patch                                                                                                                                                 |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| A rim light, a glow at edges    | After `#include <emissivemap_fragment>`: `totalEmissiveRadiance += uRim * pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 3.0);`    |
| A dissolve or reveal            | After `#include <clipping_planes_fragment>`: compare noise of the world position with `uProgress`, `discard`; add the burn to `totalEmissiveRadiance` |
| Wind, breathing, a wobble       | After `#include <begin_vertex>`: `transformed += normal * sin(position.y * 6.0 + uTime * 3.0) * uAmount;`                                             |
| Colour by height or by a mask   | After `#include <color_fragment>`: `diffuseColor.rgb = mix(...)`                                                                                      |
| Darker where the liquid is deep | After `#include <color_fragment>`: multiply by `pow(abs(dot(normal, view)), 1.4)`                                                                     |

A patch that moves vertices needs the same move in the depth material or the shadow keeps the
old shape (`customDepthMaterial` with the same `onBeforeCompile`).

## The building blocks

These are in the ready effects; lift them into your own.

```glsl
// A colour wheel from one cosine (Inigo Quilez). a, b: offset and range; c: frequency; d: phase.
vec3 palette(float t, vec3 a, vec3 b, vec3 c, vec3 d) { return a + b * cos(6.2831853 * (c * t + d)); }

// Smooth union: two distance fields melt together over the distance k.
float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

// Fresnel: 0 facing the eye, 1 at a grazing angle. Clamp before pow.
float fresnel = pow(1.0 - clamp(abs(dot(normal, viewDirection)), 0.0, 1.0), 3.0);

// Domain warping: read noise at a place that noise has moved. Everything organic starts here.
vec2 q = vec2(fbm(p), fbm(p + 4.7));
float n = fbm(p + (q - 0.5) * warp);

// A line one pixel wide at any distance.
vec2 w = fwidth(p);
float line = max(smoothstep(w.x, 0.0, abs(fract(p.x - 0.5) - 0.5)), smoothstep(w.y, 0.0, abs(fract(p.y - 0.5) - 0.5)));

// Sphere tracing inside the unit box an effect is drawn on.
vec3 direction = normalize(vLocal - uCameraLocal);       // uCameraLocal is filled in for you
float travelled = max(boxEntry, 0.0);
for (int i = 0; i < 48; i++) {
  float d = map(uCameraLocal + direction * travelled);    // distance to the nearest surface
  if (d < 0.0015) { hit = true; break; }
  travelled += d;
  if (travelled > boxExit) break;
}
// The normal of a distance field is its gradient: six reads of map() around the hit point.
```

- Noise: declare nothing and paste `dvHash`, `dvNoise`, `dvFbm` from any ready effect, or
  declare `uniform sampler2D uNoise;` for one texture read instead of eight hashes (use that
  inside loops).
- Shapes as distance fields: sphere `length(p) - r`; box `length(max(abs(p) - b, 0.0))`;
  torus `length(vec2(length(p.xz) - R, p.y)) - r`; capsule, cone and the rest are the same
  idea. Combine with `min` (union), `max` (intersection), `max(a, -b)` (cut), `smin` (melt).
- Colour written in a shader is linear. Pass colours as uniforms (`"#rrggbb"`): they are
  converted for you.

## What breaks, every time

- **An invalid number.** `pow` of a negative, `sqrt` of a negative, `normalize` of zero,
  division by zero. One such pixel is spread by bloom into a black or white frame. Clamp
  what goes into `pow` and `sqrt`; guard `normalize`.
- **Brighter than white on a page with no tone mapping.** It clips to flat white and the
  shape is gone. A reflection should peak near 1; only what must glow goes above (an edge,
  a core), and then bloom picks it up.
- **A uniform named `uSize`** is scaled to the size of the scene for you (it is a size in
  scene units). A size inside the effect's own box needs another name.
- **Additive blending on both faces** doubles the brightness: `side: "front"`, or
  `blending: "normal"`.
- **A ray march in a big box on screen** is the costliest thing a page can draw. Fewer
  steps, a smaller box on screen, half resolution in the source (the `volumetrics` guide).
- **`discard` and transparency together** sort badly. A cut-out is opaque
  (`transparent: false`) with `discard`.
- **Time that never wraps** loses precision after hours: `fract` what feeds a hash.

## React Three Fiber

`get_effect_code { format: "r3f" }` returns a component: shaders, geometry, material in
`useMemo`, uniforms updated in `useFrame`. Rules that keep it correct (the `r3f` guide has
more):

- Uniform objects are made once (`useMemo`); change `.value` in `useFrame`, never recreate.
- Scroll and pointer drive uniforms through refs, not React state.
- `frustumCulled={false}` on anything whose vertices move in the shader.

When a drei component already does it, use that instead of writing the shader. These are
exported by `@react-three/drei` 9 (check the project's version before use:
`three_docs` covers three.js itself, drei is in `node_modules/@react-three/drei`):

| Wanted                                    | drei                                                  |
| ----------------------------------------- | ----------------------------------------------------- |
| Real glass with refraction and blur       | `MeshTransmissionMaterial`                            |
| Faceted gem refraction                    | `MeshRefractionMaterial` (needs an env map and a BVH) |
| A blurry mirror floor                     | `MeshReflectorMaterial`                               |
| A wobbling or distorted blob              | `MeshDistortMaterial`, `MeshWobbleMaterial`           |
| A window into another scene               | `MeshPortalMaterial`, `RenderTexture`                 |
| Studio lighting without a file            | `Environment` with `Lightformer` children             |
| Soft ground shadow                        | `ContactShadows`, `AccumulativeShadows`               |
| Caustics under glass                      | `Caustics`                                            |
| Glints in the air                         | `Sparkles`, `Stars`                                   |
| Soft clouds                               | `Cloud`                                               |
| A motion trail                            | `Trail`                                               |
| Gentle idle float                         | `Float`                                               |
| Outlines                                  | `Outlines`, `Edges`                                   |
| SDF text in the scene, extruded text      | `Text`, `Text3D`                                      |
| Stickers on a surface                     | `Decal`                                               |
| Many copies                               | `Instances`, `Points`                                 |
| Points on a surface                       | `Sampler`                                             |
| A custom shader as a JSX element          | `shaderMaterial`                                      |
| The depth of the scene for soft particles | `useDepthBuffer`                                      |
| Lower quality when the frame rate drops   | `PerformanceMonitor`, `AdaptiveDpr`                   |

Lens effects in R3F come from `@react-three/postprocessing` (`EffectComposer` with `Bloom`,
`DepthOfField`, `Vignette`, `Noise`, `ChromaticAberration`, `ToneMapping`, `SMAA`, `N8AO`
from `n8ao`): it merges them into one pass. Order and values are in the `rendering` guide.

## Labels that follow a part of the model

A hotspot, a callout, a price tag on the 3D object: HTML, positioned from the 3D point each
frame. HTML stays sharp, selectable and styled with the page.

```js
const anchor = new THREE.Vector3(); // the point on the model, in its own space
const v = new THREE.Vector3();
function placeLabel(el, object, local) {
  v.copy(local).applyMatrix4(object.matrixWorld).project(camera);
  const behind = v.z > 1 || v.z < -1; // outside near and far: not in view
  const x = (v.x * 0.5 + 0.5) * canvas.clientWidth;
  const y = (v.y * -0.5 + 0.5) * canvas.clientHeight;
  el.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  el.style.opacity = behind ? '0' : '1';
}
```

- Call it after the camera has been placed for the frame, or the label trails by one frame.
- With `camera.setViewOffset` in use, `project` already accounts for it.
- Hidden behind the object? Compare the point's normal with the view direction
  (`normal · toCamera < 0`: facing away), or cast one ray per label, not per frame for many.
- Draw the leader line as an SVG or a rotated `div` between the anchor and the text; keep the
  text in a fixed column so labels never overlap the subject.
- Give the label container `pointer-events: none` and the labels themselves `auto`.
- In React Three Fiber: drei's `Html` does the projection; `occlude` hides it behind meshes.
- Find the anchor: `get_object` gives the part's `worldBounds`; its centre or top is the point.

## A drawn look instead of a lit one: pixels, a fixed palette, an ink line

One pass after `OutputPass` turns any scene into a stylised one. Verified on the reference
product page.

```js
export const StylisePass = {
  name: 'StylisePass',
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new THREE.Vector2(1, 1) }, // drawing buffer, in pixels
    uPixel: { value: 4 }, // size of one "pixel" in buffer pixels; 1 turns pixelation off
    uLevels: { value: 5 }, // steps of brightness from black to white
    uDither: { value: 0.6 }, // 0 hard bands, 1 fully stippled ramps
    uInk: { value: 0.75 }, // strength of the outline
    uInkColor: { value: new THREE.Color('#141018') },
  },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uPixel, uLevels, uDither, uInk;
    uniform vec3 uInkColor;
    varying vec2 vUv;
    float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
    // An ordered 4 x 4 pattern of thresholds from 0 to 1: the same for every frame, so it does not crawl.
    float bayer(vec2 p) {
      vec2 a = floor(mod(p, 4.0));
      float v = mod(a.x + a.y * 2.0, 4.0) * 4.0 + mod(a.x * 3.0 + a.y, 4.0);   // a fixed scramble of 0..15
      return (v + 0.5) / 16.0;
    }
    void main() {
      vec2 cell = max(uPixel, 1.0) / uResolution;
      vec2 uv = (floor(vUv / cell) + 0.5) * cell;                 // every block reads one texel
      vec3 col = texture2D(tDiffuse, uv).rgb;
      // The ink line: where brightness changes sharply between neighbouring blocks.
      float l = luma(col);
      float dx = luma(texture2D(tDiffuse, uv + vec2(cell.x, 0.0)).rgb) - luma(texture2D(tDiffuse, uv - vec2(cell.x, 0.0)).rgb);
      float dy = luma(texture2D(tDiffuse, uv + vec2(0.0, cell.y)).rgb) - luma(texture2D(tDiffuse, uv - vec2(0.0, cell.y)).rgb);
      float edge = smoothstep(0.13, 0.34, length(vec2(dx, dy)));
      // Snap the brightness to a few steps and keep the hue. Snapping red, green and blue each
      // on their own turns a dark brown into patches of pure red and green.
      float levels = max(uLevels, 2.0) - 1.0;
      float threshold = (bayer(floor(vUv * uResolution / max(uPixel, 1.0))) - 0.5) * uDither;
      float tone = sqrt(max(l, 0.0));                             // more steps in the darks
      float snapped = floor(tone * levels + 0.5 + threshold) / levels;
      col *= (snapped * snapped) / max(l, 0.0001);
      col = mix(col, uInkColor, edge * uInk * step(0.02, l + edge));
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `,
};
// composer.addPass(new OutputPass());
// const stylise = new ShaderPass(StylisePass); composer.addPass(stylise);
// on resize: stylise.uniforms.uResolution.value.set(canvas.width, canvas.height);
```

- **Pixel art:** `uPixel` 3 to 6, `uLevels` 4 to 6, `uDither` 0.5 to 1. Turn bloom, grain and
  fringe off: they fight the grid.
- **Toon with an ink line:** `uPixel` 1, `uLevels` 4 to 8, `uDither` 0, `uInk` 0.8.
- **Poster:** `uPixel` 1, `uLevels` 3, `uInk` 0.
- The edge here comes from brightness. A cleaner line comes from depth and normals: render a
  `MeshNormalMaterial` override pass and take the edge from that (drei: `Outlines`; three:
  `OutlinePass`).
- Give the scene plain materials and one strong light direction: a stylised pass over a
  photoreal scene keeps the photoreal clutter.
- It snaps brightness and keeps hue, so the scene's own colours decide the palette: choose
  few, clear material colours.
- A hand-picked palette instead of even steps: put the colours in a small texture and take
  the nearest (loop over them in the shader; the array length must match the count).

## Building one that is not here

1. Say the effect in one sentence of physics or geometry: "light that is brighter where
   waves cross", "a surface pushed along its normal by noise". That sentence is the shader.
2. Pick the stage: a full-screen pass (`geometry: "screen"`), a plane, a sphere, sprites, a
   box to march through.
3. Start from the nearest ready effect (`get_effect_code { kind, preset }` needs no page)
   and change one term.
4. `add_effect { kind: "custom", geometry, vertex, fragment, uniforms }`. A compile error
   comes back with its line; nothing broken stays on the page.
5. Debug by colour: end the fragment shader with the value in question
   (`gl_FragColor = vec4(vec3(value), 1.0)`), look, then put the real output back.
6. Expose what an art director would want to turn as uniforms, with sensible ranges.
7. `get_performance` before and after. Then `get_effect_code` and write the file.

On a `WebGPURenderer` project the same ideas are written in TSL (`three/tsl`) on node
materials: `three_docs { manual: "webgpurenderer" }`. The ready effects here are GLSL and are
not added to such a page.
