# Visual QA: finding and fixing what looks wrong

Run `audit_visuals` first (add `scroll: [0, 25, 50, 75, 100]` to cover the whole page). It
reads the set-up and measures a real frame. Then confirm with `take_screenshot view:"site"`
and fix in the source. This file explains every issue it reports, and the ones only eyes find.

## How to test a 3D page, in order

1. `get_errors`: failed shaders and exceptions explain half of all "it looks wrong".
2. `audit_visuals { scroll: [0, 25, 50, 75, 100] }`.
3. For each issue with `tryLive`: run it, then `take_screenshot view:"site" compare:true`.
   A fix that does not change the picture was not the cause.
4. Sizes: `set_viewport { width: 500, height: 900, pixelRatio: 3 }` (a phone), then a wide
   one (2560 × 1300). Audit and screenshot each. `set_viewport { reset: true }` after.
5. Time: `set_time pause`, `step`, screenshot: catches one-frame glitches and lets you compare
   identical frames. Always `resume`.
6. `get_performance` at the heaviest scroll position, at pixel ratio 2.
7. Look at the screenshots yourself, zoomed in on edges, gradients and where objects meet.
   The audit cannot judge composition, colour taste or timing.

## Resolution: pixelated, soft, blurry

| Issue id           | What you see                                                     | Cause                                                                                                                                     | Fix                                                                                                                                         |
| ------------------ | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `canvas-upscaled`  | Whole scene soft; text and thin edges show pixels, HTML is sharp | Drawing buffer smaller than the canvas's box × device pixel ratio: `setPixelRatio` never called, `setSize` before layout, CSS-only resize | `renderer.setPixelRatio(Math.min(devicePixelRatio, 2))`; `setSize` from the element on every resize (ResizeObserver). R3F: `dpr={[1, 2]}`   |
| `target-upscaled`  | Same, but the canvas itself is full size                         | The scene is drawn into a smaller render target and enlarged by the post chain: composer sized in CSS pixels                              | `composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h)` on resize; custom targets from `renderer.getDrawingBufferSize()` |
| `pixel-blocks`     | Visible square blocks                                            | A low-res target sampled with `NearestFilter`, or a pixelation effect                                                                     | `LinearFilter` and a full-size target, unless it is the style                                                                               |
| `soft-picture`     | Edges 2+ pixels wide everywhere                                  | An undersized pass somewhere, or a blur (DOF, bloom radius)                                                                               | `get_performance` → `passesOfOneFrame`: find the small target                                                                               |
| `canvas-stretched` | Circles are ovals                                                | CSS size and render size have different shapes                                                                                            | `setSize(el.clientWidth, el.clientHeight)` and camera aspect together                                                                       |
| `camera-aspect`    | Scene squashed after a resize                                    | `camera.aspect` not updated                                                                                                               | `camera.aspect = w / h; camera.updateProjectionMatrix()`                                                                                    |
| `css-pixelated`    | Hard blocks when the canvas is scaled                            | `image-rendering: pixelated` on the canvas                                                                                                | Remove it                                                                                                                                   |
| `pixel-ratio-high` | Fine, but slow                                                   | Pixel ratio 3 on a phone                                                                                                                  | Cap at 2                                                                                                                                    |

Pixelation that appears only **during** scroll or animation: an adaptive-resolution system
dropping the pixel ratio (drei `<AdaptiveDpr>`, `PerformanceMonitor`) under load. Check
`get_performance` there; fix the load, or raise the floor.

Pixelation only on **one object**: its texture (below), or it is drawn into its own small
render target (reflections, portals, `RenderTexture`): raise that target's size.

## Edges: jaggies, shimmer, crawling

The `antialiasing` guide goes through each of these in depth, with the shader code.

- `jagged-edges` with anti-aliasing off: `antialias: true` on the renderer.
- `jagged-edges` with it on: the scene goes through a composer, where the canvas's MSAA does
  nothing. `multisampling: 4` on the composer (or `samples` on its render target), or SMAA.
- Jaggies only on cut-out textures (leaves, hair): `alphaTest` edges are not anti-aliased.
  `alphaToCoverage: true` with MSAA.
- Sparkling highlights on metal when the camera moves: specular aliasing from a normal map
  with no mipmaps, or roughness near 0. Raise roughness, enable mipmaps.
- Thin lines flicker (wires, grid): sub-pixel geometry. Fatten with `Line2` (screen-space
  width), fade by distance, or supersample.
- Moiré on fine patterns (grilles, fabric): no mipmaps or no anisotropy; or a pattern finer
  than a pixel: fade the pattern out with distance in the shader.

## Textures

| Issue id                | What you see                                        | Fix                                                                                                             |
| ----------------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `texture-magnified`     | One surface blurry while its silhouette is sharp    | Larger source image for that camera distance; detail texture tiled on top; do not let the camera get that close |
| `texture-nearest`       | Blocky texels                                       | `magFilter = LinearFilter`                                                                                      |
| `texture-no-mipmaps`    | Sparkle and moiré when small or far                 | `generateMipmaps = true`, `minFilter = LinearMipmapLinearFilter`; KTX2 with mips                                |
| `texture-anisotropy`    | Floor turns to blur a few metres away               | `texture.anisotropy = 8`                                                                                        |
| `texture-colour-linear` | Washed-out, pale colours                            | `colorSpace = SRGBColorSpace` on colour maps                                                                    |
| `texture-data-srgb`     | Lighting looks off: too rough/shiny, normals tilted | `colorSpace = NoColorSpace` on normal/roughness/metal/AO maps                                                   |

Also: seams along UV borders (mip bleeding: add padding in the atlas, or lower `anisotropy`
on atlases); a texture upside down (`flipY`: glTF textures are `false`, TextureLoader `true`);
black texture (not loaded, or a non-power-of-two with repeat on WebGL 1; cross-origin without
CORS); a video texture frozen (autoplay blocked: muted + playsInline).

## Depth: flicker, stripes, things showing through

- `coplanar`: two surfaces in the same plane fight in stripes that move with the camera.
  Offset one (1/1000 of the camera distance), or `polygonOffset: true, polygonOffsetFactor: -1`
  on the decal.
- `depth-range`: `near` too small. Precision is spent near the camera: `near: 0.01, far: 10000`
  leaves almost none in the distance. Raise `near` first (0.1 for a room-scale scene, more for
  a landscape). Symptoms: distant surfaces flicker, shadows and decals shimmer far away.
- Objects vanish at the screen edge or when close: frustum culling with a wrong bounding
  sphere (vertices moved in the shader, skinned meshes, instances): `frustumCulled = false` or
  set the bounding sphere by hand. Or the camera's `near` plane cuts them.
- Things visible through other things: `depthTest: false`, `depthWrite: false` on an opaque
  material, or a `renderOrder` hack that outlived its reason.

## Transparency

- `transparent-depth-write`: parts of a see-through object, or objects behind it, pop in and
  out. `depthWrite: false`; sort layers with `renderOrder`.
- Objects sort wrong as the camera moves: three sorts transparent objects by their centre,
  not per pixel. Split interpenetrating transparent meshes, or use `alphaHash` /
  alpha-to-coverage (order-independent, slightly noisy).
- Inside of a glass object missing: `side: DoubleSide` renders both in one pass in the wrong
  order: two meshes (BackSide first, FrontSide second) or `forceSinglePass: false` (default
  for DoubleSide since r149).
- Dark halo around a cut-out PNG: the transparent pixels are black and get filtered in.
  `premultiplyAlpha`, or bleed the colour into the transparent area, or `alphaTest: 0.5`.
- Additive glow invisible: the background is white. Additive cannot darken.

## Colour and light

- `output-colour-space`: dark and contrasty. `outputColorSpace = SRGBColorSpace`.
- Washed-out, low contrast, grey blacks: tone mapping or sRGB applied twice (renderer and
  composer), or a colour texture left linear.
- `clipped-highlights`: flat white areas. Tone mapping, lower exposure or light.
- `banding`: steps in dark gradients, fog, vignettes. Dither: `material.dithering = true`,
  a noise/dither pass last, HalfFloat intermediate targets.
- Black object: no light reaches it and there is no environment (metals are black without
  one), normals missing or inverted, or a shader error (`get_errors`).
- Object much brighter or darker than its neighbours: a ShaderMaterial without the
  tone-mapping and colour-space includes, or `toneMapped: false`.
- Colours differ from the design: tone mapping shifts hues. `NeutralToneMapping`, or
  `toneMapped: false` on brand-colour surfaces.

## Shadows (`get_lighting` has the details)

| What you see                                | Cause                                                                                                                      | Fix                                                   |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| Blurry, blocky shadow                       | Shadow camera far larger than the scene                                                                                    | Fit `shadow.camera` to the casters; larger `mapSize`  |
| Shadow cut off in a straight line           | Shadow camera too small                                                                                                    | Enlarge it to cover the receivers                     |
| Stripes on lit surfaces (acne)              | Bias too small                                                                                                             | `normalBias: 0.02–0.05`, then a small negative `bias` |
| Shadow detached from the object             | Bias too large                                                                                                             | Lower it                                              |
| Shadow swims when the light or camera moves | Texels not snapped                                                                                                         | Static light; or cascade shadows (CSM)                |
| No shadow at all                            | `renderer.shadowMap.enabled`, `light.castShadow`, `mesh.castShadow`, `receiveShadow`: one is off; or the material is Basic | Turn all four on; use a lit material                  |
| Light leaking through walls                 | VSM bleeding, or single-sided thin walls                                                                                   | PCF; give walls thickness; `shadowSide`               |

## Geometry and transforms

- `nan-transform`: an object vanished or flickers. Find the division by zero.
- Faceted where it should be smooth: no vertex normals, or `flatShading`. `computeVertexNormals()`;
  export smooth normals.
- Dark, inside-out faces: flipped normals or negative scale. Fix in the model;
  `side: DoubleSide` only as a plaster.
- Round shapes with visible corners: too few segments (`get_realism` reports it).
- A seam on a smooth model: split normals at the UV seam; merge vertices with tolerance
  (`BufferGeometryUtils.mergeVertices`) before computing normals.

## Motion

- Stutter every second or so: garbage collection (allocations in the loop) or a timer.
- Jitter while scrolling: camera bound directly to scroll events (which fire irregularly) or
  two smoothers fighting (CSS smooth scroll + Lenis). Damp one value in the frame loop.
- Speed differs between a 60 Hz and a 120 Hz screen: motion per frame instead of per second.
  Multiply by `delta`.
- A hitch the first time an object appears: shader compile or texture upload: precompile.
- A jump after switching tabs: a huge `delta`. Clamp it (`Math.min(delta, 1 / 30)`).
- `get_animated_values` shows what the site drives per frame and on scroll.

## Things that are not bugs

A soft picture under intentional depth of field; blocks in a pixel-art style; pure white on a
white page background; banding inside a compressed video texture. Say what was measured and
ask, rather than "fixing" a decision.
