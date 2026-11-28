# How award-level 3D sites are built

What separates igloo.inc, organimo.com and their peers from an ordinary three.js page. Read this
before planning a 3D site, then the topic files for each part.

## The short version

They are not built from more geometry or more effects. They are built from:

1. **Baked assets.** Lighting, ambient occlusion and detail are computed offline (Blender,
   Houdini) and shipped as textures. The browser draws them; it does not compute them.
2. **One custom material per hero object**, written or patched in GLSL, not a stack of stock
   materials.
3. **A tiny draw-call count.** Organimo was measured at about 15 draw calls per frame. Fifteen.
4. **One art-directed post-processing chain**, tuned in the browser, the same on every section.
5. **Motion that never stops and never jumps**: damped scroll, damped pointer, eased camera.
6. **A loading sequence that hides every hitch**: shaders compiled and textures uploaded before
   the first reveal.

## Case: igloo.inc (Abeto, with Bureaux; Awwwards Site of the Year)

From the studio's own case study:

- **Tools.** 3D and textures in Houdini and Blender. Code: three.js, three-mesh-bvh, Svelte
  (for the little DOM there is), GSAP, Vite, plain JavaScript. No React.
- **Ice blocks are procedural.** A custom algorithm "grows" ice crystals inside a base shape
  (cube, cylinder), offline. Every project gets its own block. The result ships as geometry
  through **custom geometry exporters**, written to cut load time.
- **Volumes without slice sheets.** They wrote an exporter that turns VDB volume data into a
  browser format and compress it: smaller than an ordinary image. Not a strip of 2D slices.
- **Particles follow shapes.** The link section is a particle simulation that flows into the
  shape of each model, coloured by speed, glowing while it changes shape. Sound follows the
  motion.
- **The interface is drawn in WebGL**, not HTML: text is SDF glyphs, so a text scramble is an
  offset into the glyph texture and a glitch is a small shader. No style recalculation, no
  layout cost.
- **Scene transitions are shader effects**: chromatic aberration, a "tech" displacement, a
  frost effect.
- **The intro is real time**, animated in code and shaders. No video file.
- **Loading.** Textures are loaded and shaders compiled in stages, some during the first load
  and some in the background, so nothing stalls when a section first appears.
- **Workflow.** Their own tools reload shaders, textures and models while the page runs, and
  they measure frame rate on low-end devices during development, not at the end.

## Case: organimo.com (Unseen Studio)

No official write-up. Measured by third parties: three.js r151, WebGL 2, about 15 draw calls
per frame, a WordPress site with the scene in the theme. What can be seen on the page: one
product scene carried through the whole scroll, liquid and organic shader motion, a strong
grade. The lesson is in the draw-call count: a scene that looks rich is a handful of merged
meshes with baked textures and custom shaders.

## What they are made of, measured

Read from the live sites with these tools on 28 November 2026 (first screen, 1440 × 900,
headless Chrome). One frame each.

| Site            | three.js | Renderer | Draw calls | Triangles | Passes | Meshes | Lights | Lens (fov) | Largest texture | Texture memory |
| --------------- | -------- | -------- | ---------- | --------- | ------ | ------ | ------ | ---------- | --------------- | -------------- |
| organimo.com    | r151     | WebGL    | 15         | 131,000   | 8      | 7      | 0      | 34.7°      | 2048²           | 66 MB          |
| lusion.co       | r158     | WebGL    | 38         | 35,000    | 36     | 51     | 0      | 19.6°      | 1440 × 900      | 6 MB           |
| igloo.inc       | r165     | WebGL    | 49         | 105,000   | 21     | 23     | 0      | 30°        | 2048²           | 31 MB          |
| bruno-simon.com | r187     | WebGPU   | 255        | 446,000   | 17     | 509    | 1      | 25°        | 316 × 500       | 0.5 MB         |

What the numbers say:

- **No lights.** Three of the four have not one light in the scene. The lighting is baked into
  textures or written into the shaders. Real-time lights are what a first draft uses.
- **A handful of meshes.** 7, 23 and 51 on the three product and studio sites. The fourth is
  an open world you drive through, and still stays at 255 draw calls.
- **A long lens.** Every one is between 19° and 35°. Nobody ships the 50° or 75° of a
  tutorial.
- **Textures stop at 2048.** Nobody ships 4096.
- **Many passes, few draws.** The work is in the image pipeline (8 to 36 passes a frame),
  not in the object count.
- **Custom materials throughout.** 48 to 85 shader programs for a few dozen meshes: nearly
  every surface has its own.
- **Pinned versions.** r151 to r187: a site ships on the version it was built with. Check
  what the project has (`three_docs`) before using a feature.

Not every award site is three.js: activetheory.net runs on the studio's own engine, and these
tools find no scene on it.

## The pipeline, step by step

| Step             | What they do                                                                                                                | In this project                                                      |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Look development | Model and light in Blender or Houdini. Decide the look there.                                                               | `compare_to_reference` against a still from that render              |
| Baking           | Bake lighting and AO into textures (lightmap, or everything into the base colour). Bake normals from high-poly to low-poly. | Materials become `MeshBasicMaterial` + baked map, or a custom shader |
| Export           | glTF with Draco or Meshopt geometry, KTX2 (Basis) textures. Merge everything that shares a material.                        | `get_resources`, `get_performance` to check the result               |
| Material         | One shader per hero object: baked light plus the few live things (fresnel, a moving highlight, a reveal)                    | `patch_shader`, `set_shader`, `add_effect kind:"custom"`             |
| Atmosphere       | Particles, fog, dust, light shafts: cheap, they sell depth and scale                                                        | `add_effect`                                                         |
| Motion           | Scroll drives a timeline, the camera follows a curve, everything is damped                                                  | `get_camera_path`, `edit_camera_path`                                |
| Final image      | One post chain: AA, bloom on HDR highlights only, grade, grain, vignette                                                    | `set_look effects`, `get_realism`                                    |
| Hardening        | Test on a phone, cap pixel ratio, adaptive quality, preload and precompile                                                  | `audit_visuals`, `set_viewport`, `lighten_look`                      |

## What makes it feel expensive

- **Light with a direction.** One key light with a clear direction, a weaker fill, a rim from
  behind. Even on baked scenes the highlight should move a little with the pointer.
- **Roughness variation.** A surface with one roughness value looks like plastic. A roughness
  map (fingerprints, wear, brushed lines) or `set_surface detail` gives it life.
- **Fresnel everywhere.** Edges facing away from the camera are brighter and more reflective.
  A rim term in a custom shader costs one dot product.
- **Depth cues.** Fog that takes the background colour, dust in the air, depth of field on a
  hero shot. Without them the scene reads as a flat cut-out.
- **A restrained palette.** Two or three colours, one accent. Grade the whole frame so the
  scene and the page share it.
- **Grain and dither.** A little noise hides banding in dark gradients and ties CG to the page.
- **Type and UI at the same level.** The 3D can only look as good as the typography on top
  of it. Give the HTML the same care (or draw it in WebGL like igloo).
- **Sound**, when there is any, follows the motion.

## Motion rules

- Never bind the camera straight to `scrollY`. Bind a **target** to scroll and move the camera
  towards it: `current += (target - current) * (1 - Math.exp(-dt * 6))`. Frame-rate
  independent, no jumps on a mouse wheel.
- Smooth scroll with Lenis (or a virtual scroll like igloo) so wheel steps become a curve.
- The camera travels a curve (`CatmullRomCurve3`) and looks at a second curve. Edit both as
  keys: `edit_camera_path`.
- Ease everything: `power2.inOut` or `expo.out`, never linear. Durations 0.8 to 1.6 s for
  camera moves, 0.3 to 0.6 s for UI.
- Idle motion: a slow float, a breathing light, dust. A frame where nothing moves looks broken.
- Pointer parallax of a few degrees, damped.
- Respect `prefers-reduced-motion`: cut the camera travel, keep the fades.

### Is the scroll camera cinematic? Measure it

`audit_camera_motion` scrolls the page in even steps, reads the camera at each and reports what
an editor would mark on the shot. Run it after every change to the camera path.

| Issue        | What the visitor sees                       | Fix in the source                                              |
| ------------ | ------------------------------------------- | -------------------------------------------------------------- |
| `jump`       | A pop in the middle of a move               | Put the stray key on its neighbours' curve; overlap hand-overs |
| `abrupt`     | A move that starts or stops dead            | Ease both ends (smoothstep, `power2.inOut`), never linear      |
| `reversal`   | Scrolling forward takes the camera backward | Remove the overshooting key; start a shot where the last ended |
| `wag`        | The view swings left, right, left           | One smooth look-at line per shot; turn one way                 |
| `whip`       | A spin too fast to read                     | Under about 12° of turn per 1% of scroll; give it more scroll  |
| `roll`       | A tilted horizon                            | `lookAt` with up (0, 1, 0), not a slerp of rotations           |
| `dead`       | Scrolling and nothing answers               | A slow push-in during the hold, or a shorter section           |
| `busy`       | Travel, turn and zoom all at once           | One idea per shot; hold the lens                               |
| `zoom-pump`  | The lens breathing in and out               | One field of view per scene; change it at a cut                |
| `idle-drift` | The frame moving while the hand is still    | Keep sway under 0.5°; mute it while scrolling                  |

#### Measured on live sites (27 November 2026, 48 scroll steps, headless Chrome)

| Site         | Score | Total turn | Lens (field of view) | Speed variation | Cuts | Holds         |
| ------------ | ----- | ---------- | -------------------- | --------------- | ---- | ------------- |
| organimo.com | 91    | 403°       | 34.7° to 42.1°       | 0.49            | 4    | 19% of scroll |
| igloo.inc    | 59    | 93°        | 30° fixed            | 0.90            | 0    | none          |

What the two have in common, and a scene that feels restless does not:

- **Little turning.** Under about 400° of turn over the whole page. A page that turns the camera
  1,500° or more is showing the visitor the move, not the subject.
- **One lens.** igloo never changes its field of view; organimo stays inside 8°. Change the lens at
  a cut.
- **One move per shot.** organimo is: hold, one long pan with a slow zoom, cut, hold, cut, hold,
  cut, one long push-in. Four moves for the whole page.
- **Cuts between set-ups, not flights.** To get from one framing to a far one, cut (through black,
  a flash, a cloud). A fast flight between two set-ups is the move the visitor did not ask for.
- **Even speed.** Speed variation under 1: the camera does not lurch.

igloo's lower score comes from a repeated back-and-forth at each section boundary (every 12.5% of
scroll). The page scrolls by wheel steps that the tool has to steer, so part of that may be the
steering and not the site: on such a page read `confidence`, and check the flagged stops by eye.

A cut is not a fault: it is listed under `shots`. Hide it in black, a flash or a cloud. The tool
does not know the subject, so framing is judged by eye: `set_scroll` to each of `checkAt` and
`take_screenshot view:"site"`. Show only what the story needs: every shot is a push-in, a pan, an
orbit or a hold, and a shot that is none of these is a move to delete.

## Loading rules

- Show the first frame only when it is complete: `await renderer.compileAsync(scene, camera)`
  (r158 and later), then one hidden render to upload textures, then the reveal.
- Split the scene: what the first screen needs, then the rest in the background while the
  visitor reads.
- KTX2 textures stay compressed on the GPU: a 2048² texture is about 2.7 MB of video memory
  as ETC1S/UASTC instead of 22 MB as PNG. Draco or Meshopt for geometry.
- A real progress number (bytes or assets), not a fake timer. Reveal with a transition that
  belongs to the site.
- Target: under 3 s to first frame on fast 4G, under 5 MB for the first screen, 60 fps on a
  mid-range laptop, 30 fps stable on a three-year-old phone.

## When asked to build "a site like igloo.inc"

Do not copy their models, textures, shaders or layout: learn the method, make something of
the user's own.

1. Agree on the hero object and the journey (three to five scroll stations) before any code.
2. `create_scene` for the scaffold. Get a real model in early (`find_assets`, `import_asset`,
   or the user's own glTF), then `adapt_model`.
3. Light and grade live: `fix_realism`, `set_look`, `set_surface`. Compare with a reference.
4. Give the hero object one custom touch with `patch_shader` (fresnel rim, reveal, frost).
5. Add atmosphere with `add_effect` (dust, fog, snow). Subtle.
6. Camera path: `edit_camera_path`, preview, save.
7. Harden: `audit_visuals` with `scroll: [0, 25, 50, 75, 100]`, `get_performance`,
   `set_viewport` at phone size, `lighten_look`.
8. Write everything into the source: `save_look`, `save_camera_path`, `get_effect_code`,
   `apply_changes_to_code`.

Be honest about the gap: the last 20% of those sites is weeks of asset work in Houdini and
Blender by technical artists. Code gets the lighting, materials, atmosphere, motion and
polish right; it cannot invent a sculpted hero asset. Say so, and ask for the asset.
