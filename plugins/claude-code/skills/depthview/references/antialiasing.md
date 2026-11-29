# Clean edges: every cause of jaggies, shimmer and crawl, and its fix

"Jagged edges" is five different faults that look alike. Each has its own cause and its own
fix, and the fix for one does nothing for another. Find which one it is before changing
anything: `audit_visuals` measures the frame, a close screenshot tells the rest.

## Which one is it

| What you see                                                    | Fault                    | Section |
| --------------------------------------------------------------- | ------------------------ | ------- |
| Stair-steps on silhouettes and where objects cross              | Geometric aliasing       | 1       |
| Smooth dark edges, stair-steps only round bright highlights     | HDR resolve              | 2       |
| Stair-steps on cut-outs: leaves, hair, fences, text in textures | Alpha-test edges         | 3       |
| Sparkles that crawl over metal and gloss as the camera moves    | Specular aliasing        | 4       |
| Hard steps or flicker inside a shader effect, a mask, a pattern | Shader aliasing          | 5       |
| Thin wires and lines that break up and flicker                  | Sub-pixel geometry       | 6       |
| Fine textures that swim: grilles, fabric, a tiled floor far off | Texture minification     | 7       |
| Shadow edges in steps or blocks                                 | Shadow-map resolution    | 8       |
| Everything in big blocks, not just the edges                    | Resolution, not aliasing | 9       |

## Measure first

`audit_visuals { scroll: [0, 25, 50, 75, 100] }`, then read `measured`:

- `hardEdgeShare`: the share of strong edges that jump in a single pixel with no in-between
  value. The audit raises `jagged-edges` at 0.7 and above. Record it before and after.
- `sharpEdgeWidth`: 1 to 1.6 px for a full-resolution frame. 2 and up means the scene is
  drawn small and stretched: that is section 9, and no anti-aliasing will help.
- `blockSize` above 1: the same.

The frame is a still. Shimmer and crawl only show between frames: take
`take_screenshot view:"site"` at two scroll positions 1 % apart (or `set_time` `step`) and
compare the same highlight or wire in both. Then `set_viewport { pixelRatio: 1 }` and look
again: a 1× desktop monitor is where every one of these faults is worst, and most developers
test on a 2× laptop and never see them. Always `set_viewport { reset: true }` after.

## 1. Geometric aliasing: silhouettes

The choice depends only on whether the scene is drawn straight to the canvas or through
post-processing.

| Pipeline                      | Do this                                                                                                                  |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| No post-processing            | `new WebGLRenderer({ antialias: true })`. It can only be set when the renderer is created                                |
| three's `EffectComposer`      | `antialias: false` on the renderer; `new WebGLRenderTarget(w, h, { type: HalfFloatType, samples: 4 })` passed in         |
| pmndrs `postprocessing` / R3F | `<EffectComposer multisampling={4}>`; `gl={{ antialias: false }}` on the `<Canvas>`                                      |
| WebGPU (`RenderPipeline`)     | `new WebGPURenderer({ antialias: true })` for a direct draw; with passes, `fxaa()` / `smaa()` on the output, or `traa()` |
| The Depthview look            | `set_look { effects: { antialias: true } }`: 4× multisampling on its buffer and SMAA on the finished picture             |

Why the canvas flag stops working: with a composer the scene is drawn into a render target,
and the canvas's own multisampling only smooths what is drawn to the canvas, which is now one
flat quad. This is the most common cause of "anti-aliasing is on and the edges are jagged",
and the audit says so (`jagged-edges` at low severity with `antialiased`).

Multisampling costs fill rate and memory: 4 samples on a half-float target at 2560 × 1440 is
the largest buffer on the page. Rules: 4 samples, never 8; pixel ratio capped at 2; on a 3×
phone cap the ratio at 2 and keep the samples, rather than 3× with none.

When multisampling is not possible (a deferred or custom pipeline, a pass that needs the
unresolved buffer), end with a morphological pass:

- **SMAA**: sharpest of the two, finds edges and blends along them. One pass, about 1 ms.
- **FXAA**: cheaper, softens the whole picture slightly. Acceptable on a phone tier.

Both read the finished, tone-mapped picture. Put them after `OutputPass` (three's `FXAAPass`
expects sRGB input; SMAA's edge detection is tuned for it too) and **before** grain, or the
grain is read as edges and smeared.

**Supersampling** is the brute-force fix and the best-looking one where it fits: pixel ratio
1.5 on a 1× desktop screen (2.25 times the pixels) with multisampling on top. Only where the
frame time has room: measure. `set_look { quality: { supersample: true } }` does this live.

**TAA / TRAA** (three's `TAARenderPass`, `traa()` with WebGPU) gathers samples over frames:
the cleanest still image, and ghosting on anything that moves fast. Use it for a hero that
holds still, or with motion vectors; switch it off during a quick camera move.

## 2. Highlight edges that stay jagged with multisampling on

Multisampling averages the samples of a pixel **before** tone mapping. An edge between a
value of 40 (a light box mirrored in chrome) and 0.1 averages to about 10, which tone-maps to
white: the in-between pixel is lost and the edge is a stair again. Every glossy product has
this.

- Keep the brightest thing in a reflection under about 8 (light boxes of intensity 3 to 7,
  the range the look's `studio` world uses), and let bloom carry the feeling of brightness.
- Add SMAA after tone mapping as well as multisampling. The look does both.
- Do not raise the sample count: it does not help.

## 3. Cut-outs

`alphaTest` discards whole pixels: its edge is never smoothed by multisampling.

- `material.alphaToCoverage = true` with multisampling on (and `alphaTest` kept low, 0.3 to
  0.5): the alpha becomes coverage and the edge is smooth.
- Sharpen the alpha against its own screen-space gradient so the edge stays one pixel wide at
  any distance: `alpha = (alpha - cutoff) / max(fwidth(alpha), 1e-4) + 0.5`.
- Mipmaps erode cut-outs with distance (leaves vanish): scale the alpha per mip level, or use
  a signed distance field for text and icons.
- Text in the scene: `troika-three-text` (SDF) or an MSDF atlas, never a small canvas texture.

## 4. Specular aliasing: sparkles that crawl

A highlight narrower than a pixel is lit in one frame and missed in the next. Multisampling
does not help (the shading is still computed once a pixel) and FXAA only blurs the result.

- **Roughness floor.** Nothing in the scene under 0.08 to 0.1; raise glossy metal to 0.15 to
  0.25. A perfect mirror reads as fake anyway.
- **Mipmaps and anisotropy on normal and roughness maps** (`generateMipmaps`,
  `texture.anisotropy = renderer.capabilities.getMaxAnisotropy()`).
- **Curvature to roughness** in the shader, for geometry with tight bevels or dense normals.
  With `patch_shader` (or `onBeforeCompile`), after `#include <roughnessmap_fragment>`:

  ```glsl
  vec3 dvDx = dFdx(vNormal), dvDy = dFdy(vNormal);
  float dvVariance = 0.25 * (dot(dvDx, dvDx) + dot(dvDy, dvDy));
  roughnessFactor = sqrt(clamp(roughnessFactor * roughnessFactor + min(dvVariance, 0.18), 0.0, 1.0));
  ```

  It widens the highlight exactly where the surface turns faster than the pixel grid.

- **Less detail in the normal map** at distance: lower `normalScale` as the camera pulls back,
  or bake the lost detail into roughness.
- Soft, large light sources (the look's light boxes, `softness` 0.5 and up). A small hard
  light is what sparkles.

## 5. Aliasing you wrote: shaders

Any hard decision in a fragment shader is an aliased edge: `step`, `floor`, `fract`, `mod`,
a comparison, a `discard`, a sharp `smoothstep`.

- Replace `step(e, x)` with a one-pixel ramp: `smoothstep(e - w, e + w, x)` with
  `w = fwidth(x)` (or `0.7 * length(vec2(dFdx(x), dFdy(x)))`).
- SDF shapes: `alpha = clamp(0.5 - d / fwidth(d), 0.0, 1.0)`.
- Stripes, grids, checks: compute the pattern, then fade it to its average value as it gets
  finer than a pixel: `mix(pattern, average, smoothstep(0.3, 1.0, fwidth(coord) * frequency))`.
  For grid lines use the filtered form: `abs(fract(c - 0.5) - 0.5) / fwidth(c)`.
- Noise: stop adding octaves whose wavelength is under two pixels (`fwidth` of the coordinate
  tells you). High octaves at distance are pure shimmer.
- Dissolve and reveal edges: threshold on `smoothstep` with an `fwidth` width, and give the
  burn line a width of at least 2 px.
- Ray-marched and screen-space effects at half resolution: upsample with a depth-aware
  filter and jitter the start of the ray with blue noise, or their edges are 2-px stairs.

## 6. Thin geometry

A wire one pixel wide covers a different part of the pixel grid each frame.

- `Line2` / `LineMaterial` (three's fat lines) with a width in pixels of at least 1.5.
- Fade thin things by distance (opacity down as they approach one pixel), or swap them for a
  textured strip with a soft edge.
- Supersampling helps here more than anything else.

## 7. Textures that swim

- Mipmaps on (`generateMipmaps` with a power-of-two or WebGL 2 texture) and
  `minFilter: LinearMipmapLinearFilter`.
- Anisotropy at the device maximum on anything seen at a grazing angle: floors, roads, labels.
  `set_look { quality: { anisotropy: true } }` shows the difference live.
- A pattern finer than a pixel at its furthest: fade it out in the shader (section 5).

## 8. Shadow edges

Steps in a shadow are map texels. `get_lighting` names the light.

- Fit the shadow camera to what casts and receives (`left/right/top/bottom`, `near`, `far`):
  a frustum four times too large is a quarter of the resolution.
- Map size 2048 for one key light; 4096 only when measured to be affordable.
- Soft shadows (`PCFShadowMap` in current three.js, or `VSMShadowMap`) with a `radius` of 3
  to 5; `normalBias` 0.02 to 0.05 against acne rather than a large `bias`.
- A contact shadow (a blurred disc or drei `ContactShadows`) under the subject hides the rest.

## 9. Not aliasing at all

`sharpEdgeWidth` of 2 or more, `canvas-upscaled`, `target-upscaled`, `pixel-blocks`,
`css-pixelated`: the scene is drawn at too few pixels. Set
`renderer.setPixelRatio(Math.min(devicePixelRatio, 2))`, size every render target with the
drawing-buffer size (`renderer.getDrawingBufferSize`), resize them when the window does, and
remove `image-rendering: pixelated` from the canvas.

## The order to work in

1. Resolution right (section 9). Nothing else can be judged before this.
2. Multisampling where the scene is drawn (section 1).
3. SMAA on the finished picture if highlights still step (section 2).
4. Roughness floor and filtered maps (sections 4 and 7).
5. Your own shaders (section 5), cut-outs (3), wires (6), shadows (8).
6. Supersample on 1× screens if the frame time allows.
7. Measure the cost (`get_performance`, or `measure_look_cost`): edges are not worth a dropped
   frame. On a weak device give up supersampling first, then the pixel ratio above 1.5, and
   keep multisampling to the last.

## Proving it

Before and after, at the stop where it was worst and at pixel ratio 1:
`measured.hardEdgeShare`, a close `take_screenshot view:"site" compare:true`, and two frames
1 % of scroll apart for shimmer. Report the numbers. A fix whose numbers and pictures did not
change was not the cause.
