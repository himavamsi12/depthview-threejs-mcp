# Any effect, any transition: how to build what was asked for

The `effects-cookbook` guide maps a named effect to a ready one. This guide is for the request
that is on no list ("make the bottle turn into smoke and re-form as the logo", "wipe between
the two scenes like ink in water", "the page should ripple when I click"). Every such request
is built from the same small set of parts. Learn the parts and nothing asked for is new.

## The method: take the request apart

Answer five questions, in this order, before writing GLSL.

1. **What changes?** A surface (its colour, its shape), a whole object (it appears, leaves,
   becomes another), the whole picture (one scene to another), or the page (DOM and canvas
   together).
2. **Driven by what?** One number from 0 to 1, always called `uProgress`. Where it comes
   from is separate from what it does: scroll, time, a click tween, the pointer, a section
   coming into view. Build the effect against `uProgress` and it works with all of them.
3. **In what order across space?** This is the **mask**: for every pixel or vertex, _when_
   in the 0-to-1 range it changes. All the character of a transition is here (see below).
4. **What happens at the edge?** The moment a pixel changes is where the eye goes: a glow, a
   displacement, a colour split, a ripple, sparks. A transition with a plain edge is a fade.
5. **What does it cost?** One extra pass, a second scene drawn at once, a simulation. Decide
   the budget before the design depends on it.

Then build in this order: the mask as a black-and-white picture (output it as the colour and
look at it with `take_screenshot`), then the two end states, then the edge, then the driver.

## The mask: when each pixel changes

`float m = mask(uv or position)` in 0..1. Then with a soft width `w`:

```glsl
float t = smoothstep(m - w, m + w, uProgress * (1.0 + 2.0 * w) - w); // 0 before, 1 after
float edge = 1.0 - abs(t * 2.0 - 1.0);                               // 1 on the changing line
```

| Mask                         | `m =`                                                              | Reads as                             |
| ---------------------------- | ------------------------------------------------------------------ | ------------------------------------ |
| Wipe                         | `uv.x` (or `dot(uv - 0.5, dir) + 0.5`)                             | A clean cut that travels             |
| Radial, from a point         | `distance(uv, uOrigin) / maxDistance`                              | An iris; a click that spreads        |
| Noise                        | `fbm(uv * 3.0)`                                                    | Dissolve, burn, ink in water         |
| Wipe + noise                 | `uv.x + (fbm(uv * 4.0) - 0.5) * 0.3`                               | A torn or liquid front               |
| Height, in world space       | `(vWorldPosition.y - uMin) / (uMax - uMin)`                        | Builds up, drains away, a scan       |
| Cells                        | `hash(floor(uv * uCells))`, or `+ floor(uv.x * n) / n` for a sweep | Pixels, tiles, shutters              |
| Depth                        | linear scene depth from the depth texture                          | Near things first; fog rolling in    |
| Luminance of the picture     | `dot(colorA.rgb, vec3(0.299, 0.587, 0.114))`                       | Bright parts burn through first      |
| A texture                    | `texture2D(uMask, uv).r`: a painted gradient                       | Any hand-made shape: a brush, a logo |
| Per instance or per particle | a random or ordered attribute                                      | Pieces leaving one by one            |

Combine masks by adding or multiplying before the threshold. Keep `w` at least `fwidth(m)`
or the edge aliases (the `antialiasing` guide, section 5).

## The edge: what makes it look designed

Use `edge` (above) to drive one or two of these, never all:

- **Glow**: `color += uEdgeColor * edge * 2.0` (values over 1 feed the bloom).
- **Displacement**: sample each scene with UVs pushed along the mask's gradient:
  `uv + normalize(vec2(dFdx(m), dFdy(m)) + 1e-5) * edge * 0.03`. Glass, heat, liquid.
- **Colour split**: read R, G and B at three slightly different offsets scaled by `edge`.
- **Stretch**: scale UVs towards the transition's direction while `t` is mid-way (a zoom or
  smear between pictures).
- **Geometry**: in the vertex shader push vertices along the normal by `edge`, or drop them
  with gravity once `t` passes.
- **Particles**: spawn from where `edge` is high (below, "an object into particles").

## Surface transitions (one object changes look)

`patch_shader` on the object's own material, so it keeps its lighting. Compute `t` from a
world-space mask, then in the fragment stage after `#include <color_fragment>`:

```glsl
diffuseColor.rgb = mix(diffuseColor.rgb, uColorB, t);
```

and after `#include <roughnessmap_fragment>` / `<metalnessmap_fragment>` mix those too, so a
stone turns to gold rather than to gold-coloured stone. Add `totalEmissiveRadiance +=
uEdgeColor * edge;` after `#include <emissivemap_fragment>`. Appear / disappear is the same
with `if (t < 0.5) discard;` (and `alphaToCoverage` for a clean cut).

## Shape transitions (an object becomes another)

| Want                            | Technique                                                                                                                                                                                       |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Same topology, new shape        | Morph targets (`geometry.morphAttributes.position`, `mesh.morphTargetInfluences[0] = t`)                                                                                                        |
| Two different models            | Cross-dissolve: A discards with a noise mask while B appears with the inverse mask, sharing one `uProgress`, with a glowing edge                                                                |
| Into points and back            | Sample both surfaces to the same count (`MeshSurfaceSampler`), a `Points` object with `position` and `aTarget`; mix in the vertex shader with a per-point delay and a curl-noise detour mid-way |
| Assembled from pieces           | Per-part groups with a start transform far out; ease each part home with a stagger by distance from the centre                                                                                  |
| Organic: melt, inflate, crumple | Vertex displacement along the normal by noise scaled by `sin(t * PI)`: zero at both ends, so A and B are untouched at rest                                                                      |
| Slice, unfold, explode          | An attribute per face (centroid, random axis): rotate and move each face about its centroid by `t`                                                                                              |

The point morph, the piece everyone asks for:

```glsl
attribute vec3 aTarget; attribute float aDelay;  // aDelay 0..1, random or by position
uniform float uProgress;
// vertex:
float p = smoothstep(0.0, 1.0, clamp((uProgress - aDelay * 0.4) / 0.6, 0.0, 1.0));
vec3 pos = mix(position, aTarget, p);
pos += curl(pos * 0.6 + uTime * 0.1) * sin(p * 3.14159) * uScatter;  // detour, zero at rest
```

The ready `swarm` effect is this with three built-in targets (`get_effect_code { kind:
"particles", preset: "swarm" }`): replace its targets with sampled positions.

## Scene to scene (the whole picture changes)

Draw both scenes into render targets and mix them on one full-screen triangle. This is how
every "seamless world change" on an award site is made: the scenes never know about each
other, and the mix shader is where the design is.

```js
const rtA = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 });
const rtB = rtA.clone();
// each frame, only while 0 < progress < 1 (otherwise draw the one visible scene directly):
renderer.setRenderTarget(rtA);
renderer.render(sceneA, cameraA);
renderer.setRenderTarget(rtB);
renderer.render(sceneB, cameraB);
renderer.setRenderTarget(null);
renderer.render(mixScene, mixCamera); // samples tA, tB
```

```glsl
uniform sampler2D tA, tB; uniform float uProgress; varying vec2 vUv;
void main() {
  float m = vUv.x + (fbm(vec3(vUv * 4.0, 0.0)) - 0.5) * 0.3;        // the mask: choose yours
  float w = 0.08;
  float t = smoothstep(m - w, m + w, uProgress * (1.0 + 2.0 * w) - w);
  float edge = 1.0 - abs(t * 2.0 - 1.0);
  vec2 push = vec2(edge * 0.03, 0.0);                               // the edge: choose yours
  vec3 a = texture2D(tA, vUv + push).rgb;
  vec3 b = texture2D(tB, vUv - push).rgb;
  gl_FragColor = vec4(mix(a, b, t), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
```

- Sizes: the targets take the drawing-buffer size (`renderer.getDrawingBufferSize`) and are
  resized with the window. `samples: 4` or the mixed picture is jagged where the canvas was
  not.
- Cost: two scenes drawn at once for the length of the transition. Keep it under a second
  and a half, drop the pixel ratio to 1 to 1.5 for its duration if the frame time needs it,
  and never leave both rendering when `uProgress` is 0 or 1.
- With a post-processing chain: the two targets replace the `RenderPass`; bloom and tone
  mapping run once, on the mixed picture.
- Ready-made: three's `RenderTransitionPass(sceneA, cameraA, sceneB, cameraB)` with
  `setTransition(0..1)` and `setTexture(mask)` / `useTexture(true)` does the textured-mask
  version in a composer; with WebGPU, `transition(passA, passB, maskTexture, mixRatio,
threshold, useTexture)` from `three/addons/tsl/display/TransitionNode.js`. Check both with
  `three_docs` before use.
- A **camera-through** transition needs no targets: fly the camera into something that fills
  the frame with one colour (fog, a wall, a light), swap the scene on that frame, fly out.
  It is free and it is the most cinematic of all.

## The page changes (DOM and canvas together)

- **Images in WebGL**: one plane per `<img>`, sized and placed each frame from
  `getBoundingClientRect()` with an orthographic or pixel-fitted perspective camera, the
  image as its texture, the `<img>` left in the page at `opacity: 0` for layout, accessibility
  and search. Hover, scroll velocity and transitions are then shader uniforms.
- **Scroll velocity** as a uniform (`uVelocity`, smoothed): bend planes
  (`pos.y += sin(uv.x * PI) * uVelocity`), split colour, stretch. Zero at rest.
- **Route changes**: keep one canvas alive across pages (in the layout, not the page), run
  the scene-to-scene mix while the new route's DOM fades in under it.
- **Reveals on entering view**: `IntersectionObserver` sets the target of a damped
  `uProgress` per element. Not one global timeline.

## The picture itself changes (full-screen passes)

A `ShaderPass` (or a `screen` effect: `add_effect { kind: "custom", geometry: "screen" }`)
that reads the finished picture `tDiffuse`:

| Effect                  | Core                                                                                                           |
| ----------------------- | -------------------------------------------------------------------------------------------------------------- |
| Ripple from a click     | `uv += normalize(uv - c) * sin(d * 40.0 - uTime * 8.0) * exp(-d * 6.0) * uAmount * decay`                      |
| Pointer fluid, trails   | A ping-pong render target: last frame faded by 0.96 plus a brush at the pointer; read it as a displacement map |
| Pixelate in or out      | `uv = (floor(uv * n) + 0.5) / n` with `n` eased from 8 to the resolution                                       |
| Glitch                  | Rows offset by `step(0.98, hash(floor(uv.y * 40.0) + floor(uTime * 12.0)))`; R and B split                     |
| Blur to sharp           | Two-pass separable Gaussian, radius from `uProgress`; at half resolution                                       |
| Zoom / radial blur      | 8 to 12 samples along `uv - centre`, weights falling off                                                       |
| Heat haze, glass        | `uv += (texture2D(uNoise, uv * 3.0 + uTime * 0.05).rg - 0.5) * uAmount`                                        |
| Dither, halftone, ASCII | Threshold the luminance against a tiling pattern (Bayer matrix, dots, a glyph atlas)                           |
| Colour grade shift      | `mix(color, lut(color), t)`: two looks, one `uProgress`                                                        |

Order in the chain: distortions before bloom, grades after tone mapping, grain last.

## The vocabulary (what every effect is made of)

Enough of these and any reference can be read: look at it and name the parts.

- **Coordinates**: UV, world position, view direction, screen (`gl_FragCoord / uResolution`),
  polar (`atan(p.y, p.x)`, `length(p)`), cells (`floor`, `fract`), triplanar.
- **Shapes**: signed distances (circle, box, line, rounded, union with `smin`), `smoothstep`
  bands, gradients, masks from textures.
- **Randomness**: hash, value and simplex noise, fbm, **domain warp**
  (`fbm(p + fbm(p + t))`: the marble, smoke and ink look), Voronoi (cells, cracks, caustics),
  curl noise (flow with no sources or sinks: particles and smoke).
- **Light without lights**: fresnel, matcap, a cosine palette
  (`a + b * cos(6.2832 * (c * t + d))`), fake refraction (offset a background read by the
  view-space normal), dispersion (three reads at three strengths), thin-film (a palette by
  view angle), subsurface (wrap lighting plus a back-light term).
- **Time**: scroll the coordinate, loop with `fract`, ping-pong with `abs(fract(t) * 2 - 1)`,
  per-element delay (`t - delay`), ease in the shader (`t * t * (3 - 2 * t)`).
- **Memory**: feedback (read last frame), ping-pong targets (fluid, trails, reaction-
  diffusion, GPGPU particles).
- **Depth**: soft intersections, fog, edge detection (Sobel on depth and normals for an ink
  line), world position rebuilt from depth for decals and scans.

Reading a reference: what is the coordinate system (does it follow the object, the screen or
the world)? what is the shape (hard, soft, noisy)? what colours it (a gradient, a palette, the
scene behind)? what moves (the coordinate, a threshold, a displacement)? Each answer is one
line of the list above.

## Driving it

| Driver            | How                                                                                                                                                    |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Scroll            | `progress = clamp((scroll - start) / (end - start), 0, 1)` per section, then damped (lerp 0.08 to 0.12 a frame). A range, never a trigger at one point |
| Time, on an event | A tween (GSAP, or `t += dt / duration`) with an ease that matches the site's motion language                                                           |
| Pointer           | Smoothed position and velocity as uniforms; effects fall back to rest when it leaves                                                                   |
| Audio, data       | The same uniform, smoothed harder                                                                                                                      |

A scroll-driven transition must look right **stopped at any value**: people stop half-way.
Check 0.25, 0.5 and 0.75, not only the ends.

## Building it with Depthview

1. `describe_scene` for the scale. Decide the five answers at the top.
2. Mask first: `add_effect { kind: "custom", geometry: "screen" }` (or `patch_shader` on the
   object) with the mask written straight to the colour. `take_screenshot`. Fix the mask
   until it is the shape of the transition.
3. Add the end states and the edge. Drive it by hand: `set_effect { uniforms: { uProgress } }`
   at 0, 0.25, 0.5, 0.75, 1 with a screenshot at each. Every one must hold as a still.
4. Compile errors come back with line numbers and the old shader stays: fix and resend.
5. `get_performance` at `uProgress` 0.5, where both states are drawn.
6. `get_effect_code` (or the `onBeforeCompile` from `patch_shader`) into the project; wire
   the driver in the source; `audit_motion` and `audit_visuals` to check for snaps and edges.

Scene-to-scene mixing needs the render loop: that part is written in the source, then
checked in the preview at fixed scroll positions.

## What breaks

| Seen                                       | Cause                                              | Fix                                                             |
| ------------------------------------------ | -------------------------------------------------- | --------------------------------------------------------------- |
| A pop at the start or end                  | The mask range not covering 0 and 1 with the width | The `uProgress * (1 + 2w) - w` form above                       |
| Jagged transition line                     | A `step`, or targets with no samples               | `smoothstep` with `fwidth`; `samples: 4`                        |
| Colours washed or too dark in the mix      | Tone mapping twice, or not at all                  | Linear half-float targets; tone map once, on the mixed picture  |
| Stutter when it starts                     | The second scene's shaders compile on first draw   | `renderer.compileAsync(sceneB, cameraB)` while loading          |
| Frame rate halves during it                | Two full scenes at full resolution                 | Shorter; lower pixel ratio for its length; a camera-through cut |
| Nothing visible half-way                   | Both states discard at the same mask value         | B uses the inverse test of A                                    |
| Points all move at once, like a slide      | No per-point delay                                 | `aDelay`, and a detour that is zero at both ends                |
| Looks right at the ends, a mess in between | Only 0 and 1 were ever looked at                   | Screenshot 0.25, 0.5, 0.75                                      |
