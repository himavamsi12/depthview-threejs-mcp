# Rendering: from "three.js demo" to a photographic frame

## Colour management (get this wrong and nothing else matters)

- **Output**: `renderer.outputColorSpace = THREE.SRGBColorSpace` (default since r152).
- **Colour textures** (base colour, emissive, sheen colour, specular colour):
  `texture.colorSpace = THREE.SRGBColorSpace`.
- **Data textures** (normal, roughness, metalness, AO, displacement, alpha, any look-up table):
  `THREE.NoColorSpace`. Marked sRGB, they bend: normals tilt, surfaces come out too rough.
- GLTFLoader sets these itself. A hand-made `TextureLoader().load()` does not: set it.
  In R3F, `useTexture` on the `map` prop is converted for you; textures you pass to a
  ShaderMaterial uniform are not.
- Colours written in a custom shader are **linear**. `new THREE.Color('#ff8800')` converts
  from sRGB for you; a raw `vec3(1.0, 0.53, 0.0)` typed from a colour picker is wrong: convert
  it (`pow(c, vec3(2.2))`) or pass it as a `THREE.Color` uniform.
- A ShaderMaterial must end its fragment shader with
  `#include <tonemapping_fragment>` then `#include <colorspace_fragment>` (r154+; it was
  `encodings_fragment` before), or it skips both and looks different from every other object.
- With post-processing, tone mapping and the sRGB conversion happen **once, at the end**
  (`OutputPass` in three's EffectComposer; pmndrs/postprocessing does it itself). Tone mapping
  on the renderer **and** in the composer is the classic washed-out double conversion.
  Intermediate render targets: `HalfFloatType`, linear.

Symptoms: washed-out and pale = a colour texture read as linear, or sRGB applied twice. Dark
and contrasty = output not sRGB. `audit_visuals` reports both.

## Tone mapping and exposure

A lit scene produces values above 1. Without tone mapping they clip to flat white.

| Mapping                 | Use it for                                                           |
| ----------------------- | -------------------------------------------------------------------- |
| `AgXToneMapping`        | The natural default. Highlights roll off and desaturate like film.   |
| `ACESFilmicToneMapping` | More contrast and saturation: the "cinematic" look. Shifts hues.     |
| `NeutralToneMapping`    | Product colours that must match the brand: keeps hue and saturation. |
| `NoToneMapping`         | Unlit, baked or flat-design scenes where colours are already final.  |

Set `toneMappingExposure` in steps of 0.1 after choosing. UI drawn in the same canvas and
baked textures that are already tone mapped: `material.toneMapped = false`.

## Materials

`MeshStandardMaterial` is the floor; `MeshPhysicalMaterial` where one of its extras is needed
(each costs shader time: do not use it everywhere).

| Surface            | Settings                                                                                                                                                                          |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Metal              | `metalness: 1`, `roughness: 0.15–0.4`, colour is the metal's tint. Needs an environment or it is black.                                                                           |
| Plastic            | `metalness: 0`, `roughness: 0.3–0.6`                                                                                                                                              |
| Car paint, lacquer | Physical: `clearcoat: 1`, `clearcoatRoughness: 0.03–0.1`                                                                                                                          |
| Glass              | Physical: `transmission: 1`, `thickness`, `ior: 1.5`, `roughness: 0–0.1`. Costs an extra full-scene pass. For many glass objects fake it: env reflection + fresnel + low opacity. |
| Ice, frosted       | Transmission with `roughness: 0.3–0.6`, `attenuationColor`, a normal map for cracks                                                                                               |
| Fabric, velvet     | Physical: `sheen: 1`, `sheenRoughness`, `sheenColor`                                                                                                                              |
| Soap bubble, oil   | Physical: `iridescence: 1`                                                                                                                                                        |
| Skin, wax, jade    | No built-in subsurface: fake it with wrap lighting and a thickness map in a patched shader                                                                                        |

Rules: never `roughness: 0` (a perfect mirror reads as CG; 0.05 minimum). Never one flat
roughness on a hero object: add a roughness map or `set_surface detail`. `metalness` is 0 or
1, in-between only where a map blends rust or dirt. A normal map does more for realism than
ten times the triangles.

## Light

The `lighting` guide turns this section into a procedure: the rig by material, every
position as a ratio of the scene's radius, exposure read from the frame.

**Image-based lighting is most of realism.** `scene.environment` with a prefiltered HDR (drei
`<Environment>`, or `PMREMGenerator`). Metal and gloss show the environment, so _what is in
the HDRI is what the product looks like_: a studio HDRI with soft boxes gives long clean
highlights, a sunny outdoor one gives a hard hot spot. Depthview's `set_look world` builds a
studio from light boxes you can move; use it instead of hunting for an HDRI.

- `scene.environmentIntensity` (r163+) or `envMapIntensity` per material to balance it against
  direct lights. `scene.environmentRotation` to turn the highlights.
- Direct lights add shape and shadows on top: one key `DirectionalLight` with shadows, maybe a
  rim from behind. Three or four lights at most; each one is paid for per pixel.
- three.js light units are physical since r155 (`intensity` of a point light in candela,
  `decay: 2`). Old tutorials with `intensity: 1` point lights look dark: that is why.
- `RectAreaLight` gives soft studio highlights on Standard/Physical only, with no shadows:
  it needs `RectAreaLightUniformsLib.init()`.
- Background: a blurred environment (`scene.backgroundBlurriness`), a gradient, or the page
  colour. Never the raw HDRI behind a product.

## Shadows

Contact with the ground is what stops objects floating.

- `renderer.shadowMap.enabled = true`. The type defaults to `THREE.PCFShadowMap`; soften it with
  `light.shadow.radius`. (`PCFSoftShadowMap` is deprecated since r186 and falls back to it.)
  `VSMShadowMap` for wide soft shadows, with light-leak risk.
- **Fit the shadow camera to the casters.** A directional light's default box is 10 × 10
  units: on a 1-unit product a 2048 map then has 5 mm texels and the shadow is mush.
  `light.shadow.camera.left/right/top/bottom/near/far` tight around the scene, then
  `updateProjectionMatrix()`. `get_lighting` measures this.
- `shadow.mapSize` 1024–2048. 4096 only for one hero light.
- Acne (stripes on lit surfaces): `shadow.normalBias = 0.02–0.05` first, then a small
  negative `shadow.bias` (-0.0001 to -0.001). Peter-panning (shadow detached from the
  object): the bias is too large.
- A static scene does not need a shadow pass every frame: `shadowMap.autoUpdate = false`, set
  `needsUpdate = true` when something moved.
- Cheaper and softer for a product on a floor: drei `<ContactShadows>` (one top-down depth
  render, blurred) or `<AccumulativeShadows>` (accumulates a path-traced-looking shadow over
  frames, static scenes only). Or bake the shadow into the floor texture.
- Point-light shadows are six passes. Avoid.

## Ambient occlusion

Darkening in creases and where objects meet. Baked AO (`aoMap`, needs a second UV set or
shared UVs) is free at run time and looks best. Screen-space: N8AO (`n8ao` package) is the
current good default, or three's `GTAOPass`. Radius about a tenth of the scene, intensity so
that you miss it when it is off but do not see it when it is on.

## Post-processing, in order

Use `pmndrs/postprocessing` (`@react-three/postprocessing` in R3F): it merges effects into
one pass. Order:

1. Render the scene into a **multisampled HalfFloat** target (`multisampling: 4`). The
   canvas's own `antialias` does nothing once a composer is in use: turn it off.
2. Ambient occlusion (needs depth; normal pass or reconstructed normals).
3. Depth of field, if any: only for hero shots, focus on the subject, small bokeh.
4. Bloom: `mipmapBlur: true`, `luminanceThreshold: 1` so only values brighter than white glow
   (emissive with `emissiveIntensity > 1`, sun glints). Intensity 0.2–0.6. A threshold below 1
   makes the whole image hazy.
5. Tone mapping (here, not on the renderer).
6. Colour grade: a 3D LUT or lift/gamma/gain; subtle chromatic aberration at the edges.
7. Vignette (under 0.35), film grain (under 0.2 opacity). SMAA if not multisampling.

One `RenderPass`. Never two composers. Every pass at the drawing-buffer size:
`composer.setPixelRatio(renderer.getPixelRatio())`, `composer.setSize(w, h)` on resize: a
composer left at CSS-pixel size on a 2× screen is the usual cause of a pixelated site.

## Anti-aliasing

The short table. The `antialiasing` guide tells the eight kinds of edge fault apart and has
the fix and the proof for each.

| Situation                                    | Use                                                                          |
| -------------------------------------------- | ---------------------------------------------------------------------------- |
| No post-processing                           | `new WebGLRenderer({ antialias: true })` (MSAA 4×)                           |
| Post-processing                              | `samples: 4` on the composer target; or SMAA last                            |
| 1× desktop monitors, thin lines              | Supersample: pixel ratio 1.5 there, MSAA on top                              |
| Foliage, fences, hair cards                  | `alphaToCoverage: true` with MSAA, not `alphaTest` alone                     |
| Shimmering highlights on normal-mapped metal | Raise roughness slightly; mipmaps on the normal map                          |
| Temporal shimmer everywhere                  | TAA (three's `TAARenderPass`, or TRAA with WebGPU) for stills and slow moves |

## WebGPU and TSL (r170 and later)

`WebGPURenderer` (`three/webgpu`) with the node material system and TSL (three's shading
language, `three/tsl`) is where three.js is going: compute shaders, one shader source for
WebGPU and WebGL 2. Today: WebGL `WebGLRenderer` + GLSL is still what most award sites ship,
what the largest ecosystem (`postprocessing`, drei shaders) targets, and what **Depthview
inspects**. Choose WebGPU for compute-heavy work (millions of particles, fluid sims) and say
that Depthview's scene mode will not read it. ShaderMaterial, `onBeforeCompile` and
EffectComposer do not exist on WebGPURenderer: they become node materials, TSL and
`RenderPipeline` (named `PostProcessing` before). The `threejs` guide has what the manual says.
