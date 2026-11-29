---
name: depthview
description: Build finished three.js / React Three Fiber sites and scenes from nothing or against a reference site, of any kind (product page, scroll journey, studio portfolio, software landing page, editorial story, configurator, immersive world), and tune and test existing ones, through the Depthview MCP tools. Given a link to a reference and the developer's assets, it reads the reference into a pack (sections, type, colours, camera per scroll stop, what it is built with), builds every layer, and closes the gap by a measured match score per stop until it reaches the target. Works like a senior creative developer: decides the idea and one signature moment, builds, then runs a quality loop of measured gates (errors, sharpness, clean edges, light, composition, motion, frame rate, phone, taste) and keeps fixing until every one passes. Carries the method for an award-level 3D page, a design review of every scroll stop, and the three.js docs of the installed version. Read and change the live scene, fit lighting and environment to the subject from measurements, make it look realistic, add particles, smoke, clouds, fog and GLSL shaders live, build any shader effect or transition asked for (scene wipes, dissolves, particle morphs, full-screen effects), find visual bugs by measuring the real frame, fix jagged, shimmering and crawling edges at their cause, and write the result into the source code. Use when the user asks for a 3D website, landing page, hero, portfolio or product page, asks for a site like another site or gives a reference link or screenshots, hands over models, textures or other assets for a site, is building or tuning a 3D scene or site, wants it to look more realistic, premium or award-level, wants better lighting, asks for particles, smoke, clouds, fog, a shader effect or a transition, asks why a 3D page is pixelated, jagged, blurry, flickering or slow, wants a 3D site tested or checked, says they changed something in Depthview, asks to "apply the Depthview edits", pastes a Depthview change list, or asks to pair or connect Depthview.
---

# Depthview: tune a 3D scene live, then write it into the source

Depthview is a Chrome extension that opens on the developer's running site and shows its
three.js scene. Through the `depthview` MCP server you can use it as your eyes and hands:

- **Read** the scene that is really running (not what the code seems to say).
- **Measure** it: frame rate, draw calls, memory, shadows, errors.
- **Change** it on the live page at once, like a dat.GUI you can drive: values, shaders,
  objects. No reload, no source edit, the developer watches it happen and can undo it.
- **Write** what is right into the source files.

- **Create** effects on the live page: particles, smoke, clouds, fog, your own GLSL.
- **Test** it: an audit that measures the drawn frame and names each visual bug.

The developer can also change things by hand in the inspector. Those changes reach you the same
way, through `get_changes`.

## Who does what

**You do the making.** The whole process (the subject, the lighting and realism, the page,
the camera journey, the review) runs through these tools and your own file edits, with or
without the extension: `open_preview` gives you eyes on a headless page.

**The extension is where the developer places things by hand:** which view of the scene each
section shows (Camera views) and how the camera flows between them. They drag, you read it
back (`get_camera_views`, `get_camera_path_edit`, `get_changes`) and write it into the code.
Do not send the developer into the extension to fix lighting or materials: that is your work.

## How you work: decide, build, then loop until it passes

Three habits separate a finished page from a first draft. They apply to every task here,
from a whole site to one changed light.

1. **Decide like the creative lead.** Before a new page or a new effect, settle what it is:
   the idea in one sentence, one signature moment, the world (three colours, three materials,
   one kind of light), the journey, the motion language, the type. The `creative-direction`
   guide has the questions and what a jury scores (design 40 %, usability 30 %, creativity
   20 %, content 10 %). A correct build of a dull idea is a dull page.
2. **Measure, never assume.** Light, exposure, edges and motion are set from what the tools
   read on the running page (`describe_scene`, `get_lighting`, `audit_visuals`, `review_site`),
   in units of this scene's own size. The `lighting` guide fits a rig and an environment to
   the subject's material and radius; fit it again whenever the subject, a material or the
   camera journey changes.
3. **Loop until every gate is green.** After the first build and after every change, without
   being asked: reload, measure, take the worst failure, confirm its cause on the live page,
   write the fix into the source, measure again. The `quality-loop` guide has the ten gates
   with the tool and the pass mark for each:

   | Gate        | Measured by                                  | Passes when                                              |
   | ----------- | -------------------------------------------- | -------------------------------------------------------- |
   | Runs clean  | `get_errors`, `diagnose`                     | No error, no failed shader                               |
   | Sharp       | `audit_visuals` at five scroll stops         | Nothing upscaled or soft; `sharpEdgeWidth` 1 to 1.6      |
   | Clean edges | the same, and the `antialiasing` guide       | No `jagged-edges`; `hardEdgeShare` under 0.5; no shimmer |
   | Lit         | `get_lighting`, `get_realism`, `review_site` | No glare, clipping, flat frame or banding                |
   | Composed    | `review_site` and its pictures               | No high or medium issue; every `lookFor` a yes           |
   | Moves well  | `audit_camera_motion`, `audit_motion`        | Camera 85 or more; nothing snaps, jumps or sits dead     |
   | Fast        | `get_performance`                            | Frame time holds; no worse than before the change        |
   | Phone       | `review_site { phone: true }`                | Sharp, clean and composed at 390 × 844                   |
   | Taste       | the self-critique in `creative-direction`    | Every question 7 or more, from the pictures              |
   | Fresh eyes  | the `second-opinion` prompt                  | Nothing it names is left standing                        |

   When there is a reference pack, `match_reference` is the gate before all of these: 85 or
   more, on desktop and phone (the `reference-build` guide).

   Do not hand the work back while a measured gate fails and you still have a cause to try.
   Never claim a pass you did not measure in that round: a fix can break a gate that passed.
   The same failure three rounds running means the approach is wrong, not the number: read
   the guide for that area again and change the approach.

## Building a site from nothing

When the request is a page, not a tweak ("make a site for…", "a 3D landing page", "something
like igloo.inc"), read the `site-build` guide first and follow it. In short:

1. Decide the **idea** and its **signature moment** (the `creative-direction` guide), the
   **subject**, **three materials that differ**, the **palette**, the **motion language**
   and the **journey** (three to five scroll stops). Say them in a few lines and start.
2. Page and typography around a fixed canvas. Then renderer and a studio environment, a set
   with no horizon, the subject (the `modeling` guide, or a real model), one camera key per
   section with the subject placed by `camera.setViewOffset`, a restrained last pass, the
   phone layout, the reveal.
3. Before any three.js class or add-on you are not certain of: `three_docs { name }`. It
   reads the documentation from the three.js this project has installed. three.js renames
   things (`Clock`, `PCFSoftShadowMap`, `RGBELoader` are all deprecated); what you remember
   may be another version. The `threejs` guide lists what changed.
4. **Review after every round.** Start the dev server, `open_preview`, `get_errors`, then
   `review_site`: a picture of every scroll stop and the faults measured there (a glare, a
   flat frame, a horizon line, a colour fringe, copy that cannot be read, a stock box or
   sphere as the subject, no copy, a scroll that changes nothing). Fix every high and medium
   one in the source, reload, review again. Then answer its `lookFor` questions from the
   pictures and improve the weakest stop. Then `review_site { phone: true }`.
5. The rest of the loop: `audit_visuals` (sharp, clean edges), `get_lighting`,
   `audit_camera_motion`, `audit_motion`, `get_performance`, then taste and a second
   opinion. Show the developer the pictures and the scorecard, and offer the extension for
   placing the views by hand.

A first draft always has faults that only the picture shows. Never present one unreviewed.
`get_realism` at 95 says the render settings are in order, not that the page looks good: a
cube on a grey floor scores 97.

`create_site` writes the finished reference page of this method into the project (a product on
a plinth, five scroll stops, typography, phone layout): when the project has no 3D page yet,
start from it and change the subject, copy, palette and camera keys into the brief.
`create_scene` writes a scaffold of placeholder blocks: a start for tuning, not a page.

## Building against a reference, in one go

When the brief is "like this site" (a link, with or without the developer's assets), read
the `reference-build` guide and follow it. One request, many rounds that you run yourself:

1. `capture_reference { url }` reads the reference into a pack in
   `.depthview/reference/<name>/`: page length, each section and where its copy sits, the
   type with its sizes, the colours, what it is built with, the files it loads, and per
   scroll stop a picture, the frame's colours, the copy on screen and (on a three.js site)
   where its camera is. `inspect_assets { folder }` reads the developer's own files: every
   model's size, centre, materials, clips and the loaders it needs.
2. Decide the kind of site from the pack (the `site-types` guide: ten kinds, each a different
   build) and write the build sheet: the page's variables, and one row per stop.
3. Build every layer once, in the order the eye reads them: the frame of the page (the
   `page-craft` guide), the scene with the real assets, a camera key per stop, light and
   colour, the subject, motion, the signature effect, loader, phone.
4. `open_preview`, then `match_reference` after every round. It measures your page at the
   reference's stops and returns `match` (target 85), each stop's parts and the
   `differences` with what each costs. Page-level differences first, then the weakest stop.
   `stalled: true` means the difference is structural: rebuild that part, do not tune it.
5. At the target, compare the pictures side by side for what the score cannot see (shader
   detail, motion timing), then run the gates of the quality loop.

The reference teaches structure and craft. Its words, pictures, models, logo and licensed
fonts are its owner's: build with the developer's own, and say what you replaced. Hand over
the score per stop and the pictures side by side; never say "identical".

A brief with no reference: the `site-types` guide decides the kind and its recipe, then
`creative-direction` and `site-build`.

## Read the guide for the area before you write code

This skill carries reference guides. Read the one for the area you are about to work in, once
per session, **before** writing three.js code or tuning: they hold the numbers, the order of
operations and the traps. They are in `references/` next to this file; if you cannot read
files there, call `get_guide { topic }`, which returns the same text.

| Topic                | Read it when                                                                                                                                          |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `creative-direction` | Before a new page or effect: the idea, the signature moment, the world, the motion language, what a jury scores, the self-critique                    |
| `quality-loop`       | After every build and every change: the ten gates, the tool and pass mark for each, the order to fix in, when a gate will not pass                    |
| `lighting`           | Placing or changing any light or environment: the rig by material, numbers as ratios of the scene's radius, exposure from the frame                   |
| `transitions`        | An effect or transition on no list: masks, edges, scene-to-scene mixing, morphs into particles, page and full-screen effects, the vocabulary          |
| `antialiasing`       | Jagged, shimmering or crawling edges: which of eight faults it is, the fix for each, how to prove it                                                  |
| `reference-build`    | The brief is "like this site", with a link or the developer's assets: capture, the build sheet, the order of layers, the match loop, the handover     |
| `site-types`         | Before any new site: which of ten kinds it is (product, journey, portfolio, software landing, editorial, configurator, world…) and the build for each |
| `page-craft`         | The page around the scene: type scale, layout, smooth scroll (Lenis, GSAP), copy reveals, loader, cursor, page transitions, phone, reduced motion     |
| `site-build`         | Building a page from nothing: the order of work, the numbers for each step, and the faults every first draft has                                      |
| `modeling`           | There is no model file: lathe profiles, bevelled extrusions, cut detail, natural shapes, labels drawn on a canvas                                     |
| `threejs`            | Before the first line of three.js: what was renamed or removed, defaults, units, the set-up that is right in r187                                     |
| `award-sites`        | Planning a 3D site or asked for "something like igloo.inc / organimo": how those are really built, the pipeline, what makes them feel expensive       |
| `rendering`          | Colour management, tone mapping, materials, environment lighting, shadows, post-processing order, anti-aliasing                                       |
| `effects-cookbook`   | Asked for an effect by name: which ready effect to start from, patches for a model, GLSL building blocks, drei components                             |
| `shaders`            | Writing or patching GLSL: ShaderMaterial, onBeforeCompile anchors, noise, fresnel, dissolve, debugging                                                |
| `particles`          | Dust, snow, sparks, swarms: which technique for which count, GPGPU, soft particles                                                                    |
| `volumetrics`        | Clouds, smoke, fog, light shafts: sprite stacks, ray marching, what makes it fast enough                                                              |
| `performance`        | Budgets, draw calls, compression, adaptive quality, loading without hitches                                                                           |
| `r3f`                | React Three Fiber and drei: the rules, the patterns, what must never be in a component                                                                |
| `troubleshooting`    | Something does not work: nothing on screen, a model or texture wrong, slow, crashes, resize, shaders, R3F, WebGPU, the build                          |
| `visual-qa`          | Something looks wrong, or the site must be tested: every bug, its cause, how to confirm, the fix                                                      |
| `extension-ui`       | The developer asks where something is in the extension, or you need to tell them what to click: every panel, tab, switch and shortcut                 |

## 1. Connect

Call `get_status` first, always. Its `mode` says what answers the live tools:

- `"extension"`: the Depthview inspector is open in the developer's Chrome. They watch what
  you do and can tune by hand.
- `"preview"`: a headless browser this server started with `open_preview`. Nobody watches;
  you see through `take_screenshot`.
- `"none"`: nothing yet. Choose one of the two.

### Working without the extension: `open_preview`

You do not need the extension to see and work on a scene. `open_preview { url }` opens the
dev page in a headless Chrome on this machine and gives it the same hook the extension uses,
so the live tools answer the same way: `take_screenshot`, `describe_scene`, `find_objects`,
`get_object`, `set_value`, `audit_visuals`, `get_errors`, `get_performance`, `get_resources`,
`get_lighting`, the shader tools, effects, the whole realism look (`get_realism`,
`fix_realism`, `set_look`, `set_surface`, `save_look`), `set_scroll`, `set_time`,
`set_viewport`, `get_changes` and `apply_changes_to_code`.

Use it whenever no extension is paired. **Never write 3D code blind when you could look:**

1. Start the dev server if it is not running (in the background), and find its address.
2. `open_preview { url }`. If `sceneAvailable` is false: `take_screenshot` and `get_errors`;
   a scene that loads slowly needs `wait: 6000`.
3. Work as in the rest of this skill: look, change live, measure, write into the source.
4. **After every source edit, `open_preview` again** to reload the page, then
   `take_screenshot`. Build, look, fix, look again: that loop is the whole point.
5. Other screens: `open_preview` with `width`, `height`, `pixelRatio` (390 × 844 at 3 is a
   phone; 1440 × 900 at 2 a laptop), or `set_viewport { width, height, devicePixelRatio }` on
   the open page. Unlike a real window it can be any size.
6. `close_preview` when the work is done.

The scroll camera path works in the preview as well: `get_camera_path` records it,
`edit_camera_path` changes its keys and previews them, `save_camera_path` writes the file.

What the preview does not have: the developer's selection, and the developer's eyes: show
them screenshots, and tell them they can open the extension to watch and tune by hand (and
to drag the camera path's handles). Frame rates measured in a headless browser are for
comparing before and after, not absolute numbers: it may be drawing with software. It has a
clean profile: a page behind a login will not load. When the extension is paired, it is used
instead of the preview.

### With the extension

**The Studio node panel.** The developer can set a task up in the extension instead of
typing it: a **Target** (the whole scene, one model of their code, or one section of the
page), a **Reference** picture, an **Idea** in a line, and nodes for Environment, Surface and
Realism. `get_inspector_state` returns it as `studio`; when `studio.brief` is not null that
is the request. Its `mode` decides the work:

- `"tune"`: work on the models that are there (make no new ones), use `compare_to_reference`
  with no `file` for their picture, and move the same look they see (`set_look`,
  `set_surface`).
- `"create"`: they ask for a new 3D model or a new section (`studio.create`), and the
  extension makes nothing itself: you build it into their source files, following `brief`.
  `get_inspector_state { picture: true }` shows you the picture they dropped.

The `extension-ui` guide lists every node.

The developer has switches in the inspector that change what your tools return.
`get_inspector_state` reports them, and its `affectsYourTools` names the ones that matter
right now: "Site pipeline" off (the site is not drawing: `get_performance` counts nothing and
the audit cannot read a frame), an isolated object (screenshots show only that), wireframe,
live preview, a camera-path preview. Call it when a result looks wrong for no reason in the
scene. To tell the developer where to click, read the `extension-ui` guide first: do not
guess the names of panels and buttons.

| `get_status` says | Do this |

| `get_inspector_state`                  | What the developer sees and has switched in the inspector                                                                                                                                                                                                       |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `paired: false`                        | Give the developer the `pairingCode` and say: open your site in Chrome, click the Depthview icon, then **Connect AI agent** at the top right, and type the code. A browser that paired before reconnects by itself, so this is needed once. Then stop and wait. |
| `paired: true`, `inspectorOpen: false` | Ask them to click the Depthview icon on their page and keep that tab in front.                                                                                                                                                                                  |
| `sceneAvailable: false`                | The page has no readable three.js scene (not loaded yet, or it uses the WebGPU renderer). Say so. Do not guess values.                                                                                                                                          |
| `sourceLocations: false`               | Live tuning works. Exact source edits do not: you will find the code yourself (see section 4). Suggest adding `depthview-r3f-bridge` once, do not insist.                                                                                                       |

The pairing code is used once. If pairing fails, call `get_status` again for the new code.
If the `depthview` tools are missing, the project is not set up: tell the developer to run
`npx depthview-mcp init` in the project and restart the agent.

## 2. Look before you change

0. `describe_scene` once per task. It gives the scene's size in scene units (`scene.radius`),
   what the camera looks at (`focus`), the camera and every light. Size every move and every
   new object to that scale: a scene of radius 0.5 and one of radius 500 need very different
   numbers.
1. `find_objects` to locate things. Search by part of a name or by type (`"light"`,
   `"PerspectiveCamera"`), or filter with `kind`. Do not dump the whole tree for a big scene.
2. `get_object` for the one you care about. With no arguments it returns the object the
   developer has selected, which is usually what "this" or "it" means in their message.
3. Read `editable`: it is the exact list of paths `set_value` accepts for that object, with
   the current values. A path that is not in `editable` cannot be set.
4. `worldBounds` in `get_object` is the object's world-space box (`min`, `max`, `size`,
   `center`). Use it to place things next to, on top of or in front of the object.

Use `uuid` to address objects. A `name` works only when it is unique in the scene. Ids change
when the page reloads: after a reload, or after a source edit that hot-reloads the scene, call
`find_objects` again instead of reusing old ids.

## 3. Tune live

`set_value` with `{ uuid, path, value }` changes the running page immediately. For a change
that touches several values (a lighting set-up, a camera move, a material look), use
`set_values` with `{ changes: [{ uuid, path, value }, …] }`: every change is checked first,
nothing is changed if one is wrong, and one `undo_change` takes all of them back.

- Think in degrees if you like: add `degrees: true` to a `rotation` or `angle` change and it is
  converted to radians. Without it, those paths are radians.
- Results end with `next`: the step to take now. Follow it unless you have a reason not to.
- `overwritten: true` in a result means the site's own code moved the value back at once (it
  is animated, scrolled or driven by state). Do not retry: see "is it animated?" below.
- Work in small steps and check: `take_screenshot` after a visible change, then adjust. One or
  two rounds is normal. `compare: true` returns the previous picture of the same view next to
  the new one, labelled before and after: take one picture before you start, then compare.
  The tab must be in front. Three views:
  - `view: "site"`: the real page as a visitor sees it, HTML included. Judge the result here.
  - `view: "scene"`: the inspector's free camera with light and camera helpers. Use `angle`
    (`front`, `side`, `back`) to see where things are in space.
  - default: the whole tab with the inspector's panels.
- Call `select_object` on what you are changing, so the developer sees which object you mean.
- Start from the current value. To make a light "a bit warmer", read its colour and shift it;
  do not replace it with an unrelated one.
- `undo_change` takes back the latest step. `reset_changes` puts everything back, including the
  developer's own changes: ask before using it if `get_status` showed changes you did not make.

### Paths and values

| Path                                                                                                              | Value                                |
| ----------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| `position`, `scale`                                                                                               | `[x, y, z]`                          |
| `rotation`                                                                                                        | `[x, y, z]` Euler XYZ in **radians** |
| `visible`, `castShadow`, `receiveShadow`                                                                          | boolean                              |
| `color`, `material.color`, `material.emissive`                                                                    | `"#rrggbb"`                          |
| `intensity`, `distance`, `decay`, `angle`, `penumbra` (lights)                                                    | number (`angle` in radians)          |
| `fov` (degrees), `near`, `far`, `zoom` (cameras)                                                                  | number                               |
| `material.roughness`, `material.metalness`, `material.opacity`, `material.emissiveIntensity`, `material.size`     | number                               |
| `material.transparent`, `material.wireframe`, `material.flatShading`, `material.depthTest`, `material.depthWrite` | boolean                              |
| `material.side`                                                                                                   | `0` front, `1` back, `2` double      |
| `uniform.<name>`                                                                                                  | same type as the uniform has now     |

The value must have the same shape as the current one: a number stays a number, a vector stays
`[x, y, z]`. `set_value` refuses anything else and says what it expected.

Things that cannot be changed live: geometry of existing objects, swapping material types,
loading textures or models, animation code. Do those in the source. Objects, effects and
shaders _can_ be added and edited live: see "Adding and removing objects", "Effects" and
"Shaders".

`material.opacity` below 1 shows only when `material.transparent` is true.

## Before you write a value: is it animated?

Call `get_animated_values` before putting any `position`, `rotation`, `scale`, opacity or
uniform into the source, and whenever a `set_value` does not seem to stick.

- `overTime`: the site's code writes this value every frame.
- `onScroll`: the site's code writes it when the page scrolls.

A value in either list is driven by code (`useFrame`, a GSAP tween, an animation clip, a scroll
handler). A constant in JSX is then only its starting value, and `set_value` is overwritten on
the next frame. Change the code that drives it instead, and say so to the developer.

## Finding what is wrong

**Start with `diagnose`.** One call checks the page and its canvas, whether three.js and a
scene are there, errors and shaders that failed to compile, the drawn frame, the frame cost,
GPU memory, the lights and the design, and returns findings worst first, each with its fix.
When there is no scene at all it says why (no canvas, a canvas of no size, three.js not
loaded, a renderer that never draws). The `troubleshooting` guide has the cause behind every
symptom, from a black screen to a build that breaks in production.

**WebGPU.** A scene drawn by three.js's `WebGPURenderer` is read, measured and reviewed like
any other, and its values can be changed (`get_status` says `renderer: "webgpu"`). The
realism look, the effects and the shader tools refuse on it, because they draw with WebGL
code: make those changes in the source with node materials, TSL and `RenderPipeline`
(`three_docs { manual: "webgpurenderer" }`). In the extension such a page is not shown in
the 3D view: work on it through the preview.

The table below is for looking closer at one thing.

Start a "why is it slow / ugly / broken" task with the tool that measures it, not with a guess.

| Symptom                                  | Tool                  | Look at                                                                                                                |
| ---------------------------------------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Slow, stutter, hot laptop                | `get_performance`     | `fps`, `frameMs.p95`, `drawCalls`, `triangles`, `renderPasses`, `canvas.pixelRatio`, `passesOfOneFrame`                |
| Slow to load, crashes on phones          | `get_resources`       | The biggest textures and geometries; `usedBy: 1` on a huge texture; many materials that look the same                  |
| Something does not show, a black object  | `get_errors`          | `shaderPrograms` (compile failures), then `errors`                                                                     |
| Shadows blurry, cut off or missing       | `get_lighting`        | `issues` first: it names the light and the fix                                                                         |
| Looks wrong at one scroll position       | `set_scroll`          | Then `take_screenshot` with `view: "site"`                                                                             |
| Looks wrong at one moment                | `set_time`            | `pause`, then `step`, then screenshot. **Always `resume`.**                                                            |
| Wrong on small or dense screens          | `set_viewport`        | `width`/`height`, then screenshot; `pixelRatio: 2` or `3`, then `get_performance`. **Always `reset: true` after.**     |
| Pixelated, blurry, jagged, flickering    | `audit_visuals`       | `issues`, worst first: each has `evidence`, `cause`, `fix` and often `tryLive`                                         |
| Edges jagged, sparkling or crawling      | `audit_visuals`       | `measured.hardEdgeShare` and `sharpEdgeWidth`, then the `antialiasing` guide: eight faults that look alike             |
| Scroll camera jerky, busy, not cinematic | `audit_camera_motion` | `score`, `verdict`, `issues` with scroll ranges, `shots` (what the camera does where), `checkAt` (stops to screenshot) |

## Testing a 3D page for visual bugs

`audit_visuals` checks the set-up of the scene **and measures the pixels of a real frame**, so
it finds what is visibly wrong even when the cause is deep in the site's own pipeline:

- **Resolution**: a canvas or a render target smaller than the screen (the usual "why is it
  pixelated"), a squashed canvas, a camera aspect left behind by a resize, blocky upscaling.
- **Edges**: stair-stepped silhouettes; anti-aliasing that is switched on but does not reach
  the scene because it is drawn through post-processing.
- **Textures**: too small for their size on screen, `NearestFilter`, no mipmaps, no
  anisotropy, colour textures not marked sRGB, data textures marked sRGB.
- **Depth**: a near/far range that causes z-fighting, flat surfaces lying in the same plane.
- **Also**: see-through objects that write depth, NaN transforms, shadow set-up, banded
  gradients, clipped highlights, a blank frame, a lost WebGL context.

How to use it:

1. `get_errors` first, then `audit_visuals { scroll: [0, 25, 50, 75, 100] }`: texture, depth
   and resolution problems depend on where the camera is, and each issue comes back with the
   scroll positions it shows at.
2. **Confirm before you fix.** Where an issue has `tryLive`, run that call, then
   `take_screenshot view:"site" compare:true`. If the picture did not change, that was not
   the cause: say so.
3. Phone check: `set_viewport { width: 500, height: 900, pixelRatio: 3 }`, audit again,
   `get_performance`, then `set_viewport { reset: true }`.
4. Report worst first: what is wrong, the measured evidence, the source change. Then fix in
   the source and audit again to prove it is gone.

`measured` in the result holds the raw numbers: `sharpEdgeWidth` (about 1 to 1.6 px for a
full-resolution render, 2 and up when something is rendered small and stretched),
`hardEdgeShare` (edges with no in-between pixel: no anti-aliasing), `blockSize`, `bandShare`.
A deliberate style (pixel art, heavy depth of field) reads as an issue: ask, do not "fix" a
decision. The audit cannot judge composition or taste: look at the screenshots yourself. The
`visual-qa` guide explains every issue id, and the bugs only eyes find. The `test` prompt
walks through all of it.

Rules of thumb for `get_performance` (they are starting points, not laws):

- Over about 200 draw calls: merge geometry, use `InstancedMesh`, or share materials.
- `renderPasses` well above 1 with no post-processing: shadow-casting lights. See `get_lighting`.
- `canvas.pixelRatio` above 2: cap it with `Math.min(devicePixelRatio, 2)`. Confirm with
  `set_viewport { pixelRatio }` and a second measurement before claiming a gain.
- Frame rate equals the screen refresh rate at best. 60 on a 60 Hz screen says "fast enough",
  not how much room is left: compare `frameMs.average` instead.

Prove a fix: measure, change, measure again, and report both numbers. To learn what one object
costs, `remove_object` it, measure, then `reset_changes`.

## Camera views: the page on load and each section

The easy way to answer "change what shows when the page loads", "show the watch from the
left in the features section" or "the camera should stop on each section". A view is what the
site camera shows at one place on the page; the path between views is built for you.

1. `get_camera_views` lists them: view 1 is the page on load (scroll 0), then one per page
   section, each with its scroll `percent`, camera `position`, `target`, `fov`, `hold` and
   `changed`. The first call scrolls the page once to find the sections. It works when the
   camera does not move at all yet: every view starts as the one the site has.
2. `set_camera_view` sets one. `view` is its number, id or section label. Say what to show in
   one of three ways:
   - `frame: { object, from, fill }` shows an object: `from` is `front`, `back`, `left`,
     `right`, `top`, `front-left` or `front-right`; `fill` (0.05 to 1) is how much of the
     screen it takes. The pose comes from the object's measured size.
   - `position` and/or `target` for exact numbers (one alone keeps the other).
   - `fromView: true` takes the view the developer framed by hand in the inspector. Use it
     when they say "I put the camera where I want it".
     `hold: true` keeps the camera still while that section scrolls past. `reset: true` puts a
     view back.
3. The call leaves the page on that view, drawn by the site camera on the edited path:
   `take_screenshot` with `view: "site"` and judge it. Is the subject in frame, clear of the
   page's text, not cut off? Change `fill`, `from` or `target` and look again.
4. Save as for any path: `save_camera_path`, or rewrite the developer's own camera code (next
   section). A camera that did not move before needs `useCameraPath(path)` from
   `depthview-r3f-bridge/camera-path` inside `<Canvas>`; ask before removing their camera code.
   A one-screen page has one view: write its position, look-at and fov into the camera in the
   source instead.

The developer does the same by hand under **Camera views** in the side panel: pick a view,
drag the 3D view, press **Use this view**. Their views reach you through `get_camera_views`.
Prefer views over single keys; `edit_camera_path` is for a point between two views.

## The scroll camera path

`get_camera_path` records where the site camera is along the scroll. To change that path:

1. `edit_camera_path` with `action: "start"` turns the recording into a few keys. The
   developer can also do this in the inspector (Camera views > Set camera views) and drag the
   keys; their edits reach you the same way.
2. Each key: scroll `percent` (0 top, 100 bottom), camera `position`, look-at `target`, `fov`,
   in world space. Between keys the camera follows a smooth curve through the positions and
   through the targets.
3. Move keys with `action: "set_key"` (`index`, `position`, `target`, `fov`, `percent`), add one
   with `"add_key"` at a `percent`, remove one with `"remove_key"`. Size moves to the scene
   (`describe_scene`).
4. `action: "preview"` puts the site camera on the edited path. Then `scroll` (in the same call)
   or `set_scroll`, and `take_screenshot` with `view: "site"` to see what a visitor sees.
5. To put it into the project, `get_camera_path_edit` first, then either:
   - `save_camera_path` when the project uses (or the developer wants) `useCameraPath(path)`
     from `depthview-r3f-bridge/camera-path` with a `camera-path.json`, or
   - rewrite the developer's own scroll camera code with the keys (GSAP timeline values,
     curve points, `useFrame` targets). Keep their library and structure; read the code first.
     The `camera-path` prompt walks through it.

The inspector's preview does not change the site's code: nothing is written until you save or
edit the source.

## Lighting and environment that fit the subject

Never copy light numbers from another scene. Read this one and derive them (the `lighting`
guide has the whole procedure):

1. `describe_scene` for the radius **R** and the focus; `get_object` on the subject for its
   bounds; `get_lighting` and `get_realism` for what is there.
2. Pick the world by what the subject is mostly made of: `studio` for metal and glass,
   `softbox` or `overcast` for matte, `night` for something that glows, a sky for a place.
   Metal or glass with no environment is black, whatever the lights.
3. Key light 35 to 50° to the side and 30 to 45° up at 4 R; a rim from behind at 1.5 to 2
   times the key; fill from the world, not from another light. Shadow box ±1.3 times the
   subject, with a contact shadow under it.
4. Exposure from the frame: the lit side at about two thirds of white, under 1 % of the
   frame at white, detail left in the shadow side. `review_site` reports `glare`,
   `clipped-highlights` and `flat-frame`; lower the world before the exposure.
5. Check every scroll stop, not only the top: turn the world or move one box when a stop
   glares or goes flat. Fit again after a new model (`adapt_model`), a material change or a
   new camera journey. `save_look` writes it.

## Making a scene look real

Use this when the developer wants the scene to look realistic, premium, "like a product shot",
or less like a first draft. Realism is a handful of settings, not more geometry, and Depthview
holds them as one object, the **look**: colour management, render quality, world lighting,
shadows, surface materials, bevelled edges and lens effects. You tune it on the live page and
save it once. Do not hand-write environment, lighting or post-processing code while the look
can do it: you cannot see your own code's result, but you can see the look's.

1. `get_realism` gives a `score` out of 100, the `issues` (each with why it matters), and the
   current `look`. Issues with `fixable: true` can be fixed live; the others need a change in
   the source, and `detail` says which.
2. `fix_realism` applies the one-click fixes: filmic tone mapping, full pixel ratio, studio
   world lighting, soft shadows, bevelled edges, and (with the dev bridge) anti-aliasing and
   ambient occlusion. One `undo_change` takes it back.
3. `take_screenshot` with `view: "site"` and `compare: true`, and look at it. Every later step
   too. The score says the basics are in place; only the picture says it looks good.
4. Tune with `set_look` (a partial patch) and `set_surface` (one object):

   | What                | How                                                                                                                                                                     |
   | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | Metal and gloss     | A `world` with light boxes. `studio` for metal and glass, `softbox` for bright product shots. A highlight is a light box mirrored in the surface.                       |
   | Move a highlight    | Send the whole `world.boxes` list back with one box changed (`azimuth` around, `elevation` up), or turn everything with `world.rotation`.                               |
   | Broad soft gradient | A large box (`width`, `height` 60 and up) with `softness` near 1. A small bright box gives a sharp glint.                                                               |
   | Surface             | `set_surface` with a `preset` (`polished-metal`, `brushed-metal`, `gold`, `car-paint`, `glass`, `plastic`, `ceramic`, `rubber`), then single values over it.            |
   | Metal values        | `metalness` 1, `roughness` 0.1 to 0.4. Never 0: a perfect mirror reads as fake.                                                                                         |
   | Sharp CG edges      | `bevel` `mode: "all"`, `amount` 0.03 to 0.08. Boxes and cylinders only; other shapes are bevelled in the modelling tool.                                                |
   | Clipped highlights  | `color.toneMapping`: `agx` (most natural), `aces` (contrast), `neutral` (brand colours stay exact). Then `exposure` in steps of 0.1.                                    |
   | Floating objects    | `shadows.mode: "on"`, `softness` 3 to 5. Needs a directional or spot light in the scene.                                                                                |
   | Pixelated picture   | `quality.pixelRatio: 2`. Jagged edges: `effects.antialias` (multisampling plus SMAA on the finished picture). Blurry floors: `quality.anisotropy`.                      |
   | Edges on 1× screens | `quality.supersample: true` draws 1× screens at 1.5. Sparkling metal: roughness 0.15 and up. The `antialiasing` guide has the rest.                                     |
   | Lens                | `effects`: `ao` on; `bloom` only when something is brighter than white, strength under 0.3; `vignette` under 0.35; `grain` under 0.2. More than that reads as a filter. |

5. Read `notes` in every result. It lists what the page could not do: an effect that needs the
   dev bridge, a value that needs `MeshPhysicalMaterial`, a shape that cannot be bevelled.
   Fix those in the source, do not retry.
6. Lens effects run with the project's own three.js, through the dev bridge. When they are
   locked, offer to add it: `depthview-r3f-bridge` as a dev dependency, and `depthviewVite()`
   from `depthview-r3f-bridge/vite` in the Vite `plugins`. Ask before installing. It only
   exists in the dev server.
7. When the developer says it looks right, `save_look` writes `src/depthview-look.json`. Its
   `usage` is the code that applies it (three >= 0.160):
   - React Three Fiber: `<DepthviewLook look={look} />` from `depthview-r3f-bridge/look/react`,
     inside `<Canvas>`.
   - Plain three.js: `const applied = applyLook({ renderer, scene, camera }, look)` from
     `depthview-r3f-bridge/look`, then `applied.render()` in place of `renderer.render(...)`.

   Surfaces and bevels are matched by object **name**: give those objects a name in the source
   first. Ask before replacing the developer's own lighting or effect code. `depthview-r3f-bridge`
   must then be a normal dependency, not a dev one.

### Frame rate is part of realism

A look that drops frames is worse than a plain scene. `get_realism` reports `performance`:
`fps` with the look on and `siteFps` without it, measured on the developer's machine with the
inspector open (compare the two with each other, not with 60).

- When the look costs more than a fifth of the site's frame rate, the check raises a
  `performance` issue. `measure_look_cost` switches each heavy part off in turn and reports
  the milliseconds it adds: full resolution, shadows, smooth edges, ambient occlusion, bloom,
  depth of field, bevels.
- `lighten_look` steps the look down in a fixed order (shadow detail, pixel ratio, depth of
  field, ambient occlusion, bloom, smooth edges) until the frame rate is back. World lighting,
  tone mapping, bevels and surfaces are never given up: they cost nothing per frame.
- Before saving, set `performance: { adaptive: true }` with `set_look`: the saved look then
  takes the same steps by itself on a device that cannot hold `targetFps` (30, 45 or 60).

### Fine detail without geometry

`set_surface` with `detail: { pattern, strength, scale, text }` draws relief into a generated
normal map: `brushed` (a brushed-metal finish), `rings` (concentric grooves, for a coin or a
dial), `hammered`, `knurl` (a tool grip), `text` (engraved around the centre, like the legend
of a coin). It costs one texture, no triangles, and stays sharp when the camera is close. The
object needs UV coordinates. Keep `brushed` under 0.3: more reads as scratches. `detail: null`
takes it off.

### Real models and textures

When the scene needs shapes or surfaces that primitives cannot give, use the free library
(Poly Haven, CC0: no attribution, fine for commercial work):

1. `find_assets` with `type` `model`, `texture` or `hdri` and a few words. Show the developer
   the candidates (each has a `page` with pictures) and let them choose.
2. `import_asset` downloads it into `public/assets/<id>/` and returns `usage`: the code that
   loads it. Start at `resolution: "1k"`; it refuses anything over the size budget instead of
   bloating the page. Ask first: it writes files.
3. Add the code where the scene is built, name the meshes you will tune, reload, screenshot.
4. `adapt_model` with the model's name (see below), then `get_performance`. If `notes` gives a
   `gltf-transform` command for a large model, offer to run it.

### Fitting a new model into the scene

A model dropped into a tuned scene usually looks pasted in: no shadow, wrong size, floating,
washed-out textures. `adapt_model` measures it on the live page and fixes what the numbers
decide:

- soft shadows on, every mesh casting and receiving, the shadow area fitted to the scene
- texture colour spaces (colour maps sRGB, normal and roughness maps plain numbers)
- anisotropic filtering, and a studio world when there was nothing to reflect
- depth-of-field focus at the model, ambient-occlusion radius at the size of the scene
- reflections turned down when the model clips to white on screen and the scene does not
- the look lightened when the frame rate dropped

What depends on intent comes back as `advice`, with the measurement:

- `gap`: how far the model floats above (or is sunk into) the surface under it, measured
  against that surface's triangles. `adapt_model { name, ground: true }` sets it down.
- `relativeSize`: its size against the other models. Twenty times off is usually a unit
  mismatch. `adapt_model { name, scale: 0.01 }` fixes it. The real size is not in the file.
- Basic, Lambert or Phong materials, triangle count and texture size: fix in the code or
  with the `gltf-transform` command given.

Tell the developer the numbers and ask before scaling or grounding: a model can be meant to
float. A model is a top-level object of the scene, so give it a name in the code. The saved
look keeps the fit, and fits itself again when models finish loading on the real site
(`adapt.follow`, on by default).

### Matching a reference picture

When the developer shows a picture of the look they want (a screenshot of another site, a
render), put it in the project or have them drop it into Realism > Match a reference, then
`compare_to_reference`. It returns `match` and the `differences`, biggest first: brightness,
contrast, shadow depth, highlights, warmth, saturation, vignette, sharpness. Each has `advice`
and, where the look can close the gap, a `patch` for `set_look`. Apply one, compare again
(no `file` needed), and stop when `match` stops rising. It measures light and colour, not
shapes: judge composition and materials yourself with `take_screenshot`. Learn from a
reference; do not copy another site's models, textures or code.

### Starting from nothing

`create_scene` writes a working starter into the project: `product-hero` (one product on a
pedestal, the camera moving around it on scroll) or `scroll-journey` (three stations and a
camera that travels between them), as `r3f` or plain `three`. It makes the scene file,
`look.json`, `camera-path.json` and returns `mount`, the code that puts it on a page. Use it
instead of writing a first scene by hand, then replace the placeholder objects and tune. The
`new-scene` prompt walks through it.

The developer has the same controls in the inspector's **Realism** tab and may change them
while you work: call `get_realism` again before you build on an earlier result.
`set_look` with `reset: true` puts the site back.

### The site's own controls

For values the developer will keep tuning (a roughness, a light's strength, a speed), declare
them in the code where they are used:

```ts
import { depthviewControls } from 'depthview-r3f-bridge/controls';

const coin = depthviewControls('Coin', {
  roughness: { value: 0.32, min: 0, max: 1 },
  spin: true,
  tint: '#c9ccd1',
});
// read coin.roughness where the scene uses it (it is updated in place)
```

In React: `useDepthviewControls('Coin', {...})` from `depthview-r3f-bridge/controls/react`; the
component renders again when a value changes. They appear in the inspector under Realism >
Your site's controls, named after the group. `get_site_controls` lists them,
`set_site_control` changes one live (the site's own code reacts), and `save_site_controls`
writes changed values back into that call: only the literal changes. Without the inspector the
values are the ones in the code; nothing is added to the production site.

## Shaders

1. `get_shader` shows the GLSL that runs, with line numbers. When `kind` is `"compiled"` it is
   the whole program with three.js's own code expanded: good for understanding, not for
   pasting back.
2. Read the material's source in the project files. That is what you edit.
3. `set_shader` with the complete new `vertex` and/or `fragment` source tries it live. It
   returns the compiler's errors with line numbers. A shader that does not compile is put back
   at once, so nothing stays broken: fix and send again.
4. When it compiles and a `take_screenshot` looks right, write the same source into the file.

Only `ShaderMaterial` and `RawShaderMaterial` can be replaced whole (`canBeReplaced` in
`get_shader`). Existing uniforms are set with `set_value` and the path `uniform.<name>`.

### Built-in materials: `patch_shader`

A `MeshStandardMaterial` (or Physical, Basic, Lambert...) keeps its lighting, shadows and
reflections while you inject GLSL into the shader three.js generates for it: what
`onBeforeCompile` does in source. Use it for vertex displacement, wind, a fresnel rim, a
dissolve or reveal, colour by height.

```json
{
  "name": "Rock",
  "patches": [
    {
      "stage": "vertex",
      "find": "#include <common>",
      "replace": "#include <common>\nuniform float uTime;\nuniform float uAmount;"
    },
    {
      "stage": "vertex",
      "find": "#include <begin_vertex>",
      "replace": "#include <begin_vertex>\n  transformed += normal * sin(position.y * 6.0 + uTime * 3.0) * uAmount;"
    }
  ],
  "uniforms": { "uAmount": 0.1 }
}
```

- Each patch replaces one piece of the shader, usually an `#include <...>` line with itself
  plus your code. The `shaders` guide lists the anchors and what each lets you change.
- Declare new uniforms by patching `#include <common>`. `uTime` (seconds) is filled in for
  you; give the others in `uniforms` (a number, 2 to 4 numbers, or `"#rrggbb"` for a vec3).
- Send the whole list each time: it replaces the previous patch. `patches: []` removes it.
- A patch that does not compile, or whose `find` is not in the shader, is taken out again and
  reported (`errors`, `missed`).
- The result has `onBeforeCompile`: the same patch as source for the project. It is live only
  until that is written into the file.

### Anything that is not on a list: effects and transitions

A request no preset covers ("wipe between the two scenes like ink in water", "the bottle
turns to dust and re-forms as the logo", "ripple the page where I click") is built from the
same parts every time. Read the `transitions` guide, then:

1. Name what changes (a surface, an object, the whole picture, the page) and drive it with
   one number, `uProgress`, from 0 to 1. Scroll, time and clicks only feed that number.
2. Build the **mask** first: for each pixel or vertex, when in 0 to 1 it changes (a wipe, a
   radius from a point, noise, height, cells, depth, a painted texture). Write it straight
   to the colour and look at it.
3. Add the two end states, then the **edge** (a glow, a displacement, a colour split): the
   edge is what makes it look designed rather than faded.
4. Step `uProgress` through 0, 0.25, 0.5, 0.75 and 1 with a screenshot at each. A
   scroll-driven transition must hold as a still at every value.
5. Scene-to-scene: both scenes into multisampled half-float render targets, mixed on one
   full-screen triangle, only while the transition runs. Or fly the camera through one
   colour and swap on that frame: free, and the most cinematic.

Every hard `step` in a shader is a jagged edge: use `smoothstep` with an `fwidth` width.

## Effects: particles, smoke, clouds, fog, your own shaders

`add_effect` puts an effect into the live scene, built from the site's own three.js and sized
to the scene. `list_effects` gives every preset and every uniform with its range.

| Kind        | Presets                                                                                          | What it is                                                                                                                                                                                                              |
| ----------- | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `particles` | `dust`, `snow`, `embers`, `fireflies`, `rain`, `stars`, `galaxy`, `swarm`                        | Camera-facing sprites drifting through a box, wrapping round. No simulation: cheap, and deterministic for screenshots                                                                                                   |
| `smoke`     | `smoke`, `steam`, `ground-mist`, `fire`                                                          | Rising puffs shaped by noise, growing and fading over their life                                                                                                                                                        |
| `clouds`    | `cumulus`, `overcast`, `wisps`, `sunset`                                                         | A ray-marched volume in a box, lit from a direction                                                                                                                                                                     |
| `fog`       | `ground-fog`, `haze`                                                                             | The same volume, thin and low                                                                                                                                                                                           |
| `shader`    | `water`, `aurora`, `hologram`, `shield`, `light-shaft`, `backdrop`, and the creative shelf below | Ready-made shader objects: a rippling reflective surface; a curtain of light; glowing spheres to scale around an object; a cone of light (its point at the lamp); a drifting gradient with grain behind the whole scene |
| `custom`    |                                                                                                  | Your own vertex and fragment GLSL on a `plane`, `box`, `sphere`, `sprites` or full-`screen` triangle                                                                                                                    |

**The creative shelf** (kind `shader`): `liquid-metal` (a chrome blob), `metaballs`,
`gradient-mesh` (a four-colour flowing background), `portal`, `dissolve`, `flame`, `caustics`,
`iridescent`, `star`, `nebula`, `grid`, `ring-pulse`, `toon`, `electric`, `point-wave`. When
the developer asks for an effect by name, read the `effects-cookbook` guide first: it maps
the request to the effect to start from, gives the patch for putting a look on their own
model, the GLSL building blocks, and the drei components that already do it.

`swarm` is thousands of sprites that flow between a sphere, a ring and a box: drive its
`uShape` (0 to 3) from scroll or time in the source for a shape-forming particle transition.
Every preset is a starting point for your own: `get_effect_code` gives its full GLSL, and
`set_effect` with `vertex` / `fragment` replaces it live. `list_effects` and
`get_effect_code { kind, preset }` need no page at all.

The loop is the same as for everything else: add, look, tune, measure, write.

1. `describe_scene` for the scale, then `add_effect { kind, preset }`. It lands where the
   camera looks (clouds: above that); `position` and `scale` (the size of its box) place it.
   Particles, clouds and fog fill a box centred on `position`. Smoke rises **from**
   `position`, `scale.y` high: put it on the thing that smokes. Fog belongs on the ground:
   `position.y` = the floor's height (`get_object` on the floor gives `worldBounds`) plus half
   of `scale.y`. Both are ordinary values afterwards: `set_value` with `position` or `scale`,
   or the developer drags it.
2. `take_screenshot view:"site"`, then `set_effect { uuid, uniforms: {...} }` with only the
   uniforms to change, one kind of change per step. `count` changes the number of sprites.
3. **Keep it subtle.** An effect is noticed second, after the subject. Dust: a few hundred
   sprites at low opacity. Smoke: opacity 0.15 to 0.4. Clouds and fog may sit around the
   subject when the result says `sceneDepth: true`; keep them clear of it otherwise.
4. Point a volume's `uLightDir` at the scene's key light (its position from
   `describe_scene`), and take `uLightColor` / `uShadowColor` from the scene's light and
   shadow colours, or the cloud is lit from somewhere else than everything around it.
5. `get_performance` before and after. More than a fifth of the frame rate: fewer sprites,
   lower `uSteps`, a smaller box on screen. Volumes are the costliest thing a page can draw.
6. When the developer says it is right: `get_effect_code { uuid, format: "r3f" | "three" }`
   returns a self-contained file (shaders, geometry, material, per-frame update) with the
   tuned values and its place in the scene. Write it into the project, mount it, then
   `reset_changes` to take the live one away. `get_changes` lists live effects under
   `effects`: they are never written automatically.

### Writing your own (`kind: "custom"`, or `set_effect` with `vertex` / `fragment`)

Write the shaders as for a three.js `ShaderMaterial`:

- `position`, `normal`, `uv`, `modelMatrix`, `modelViewMatrix`, `projectionMatrix`,
  `viewMatrix`, `normalMatrix` and `cameraPosition` are declared for you. No `#version` and no
  `precision` line. Write `gl_FragColor`, `varying`, `attribute`, `texture2D`.
- End the fragment shader with `#include <tonemapping_fragment>` and
  `#include <colorspace_fragment>`, or it will not match the rest of the scene.
- Declare `uniform float uTime;` (seconds, follows `set_time`), `uniform vec2 uResolution;`
  (drawing buffer in pixels) or `uniform vec3 uCameraLocal;` (camera in the object's space)
  and they are filled in every frame. Give every other uniform a value in `uniforms`.
- `geometry: "sprites"` gives `count` quads with `position` (a random point in the unit box,
  the same for the quad's vertices), `attribute vec2 dvCorner` (-1..1) and
  `attribute vec4 dvSeed` (four random numbers). `"screen"` is one triangle covering the
  screen: `gl_Position = vec4(position.xy, 0.0, 1.0)`.
- Set `transparent`, `blending` (`normal` / `additive`), `depthWrite`, `depthTest`, `side` to
  match: glow is `additive` with `depthWrite: false`.
- A shader that does not compile adds nothing (or is put back) and the compiler's errors come
  back: fix and send again. Editing a built-in effect's shader turns it into a custom one.
- **Textures.** A `sampler2D` uniform takes `{ "texture": "file:public/smoke.png" }` (an
  image in the project: png, jpg or webp, read as colour, v upwards, repeating) or
  `{ "texture": "scene:<uuid>" }` (a texture the page already has; `get_resources` lists them
  with ids).
- **Noise.** Declare `uniform sampler2D uNoise;` and you get a 256 × 256 tiling noise
  texture. One read gives 3D value noise (see `dvNoise` in the clouds shader from
  `get_effect_code { kind: "clouds" }`): use it in any loop instead of computed noise.
- **Scene depth.** Declare `uniform sampler2D uDepth; uniform float uHasDepth;` (and
  `uniform vec2 uResolution;`) to read the depth of the solid scene behind the pixel at
  `gl_FragCoord.xy / uResolution`, valid while `uHasDepth > 0.5`. That is how the built-in
  clouds and fog stop at the objects inside them and smoke fades where it meets a floor.
  `uniform mat4 uDepthToLocal;` turns `vec4(screen * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0)` into
  the object's own space (divide by w). The result of `add_effect` says `sceneDepth: true`
  when the page could provide it; when it is false the effect draws as if nothing were there.

In the written code the depth is an option you pass in (`depth` prop, or the second argument
of `update`): drei's `useDepthBuffer()` or your render target's `depthTexture`, at the size of
the canvas. Without it the effect ignores what it touches. Still for the source only: half
resolution for large volumes (the `volumetrics` guide). The `effect` prompt walks through
adding one.

## Adding and removing objects

- `add_object { copyOf: uuid }` duplicates an object. Always possible.
- `add_object { kind }` makes a `box`, `sphere`, `plane`, `Group`, or a light of a type the page
  already uses. The classes come from the site's own three.js, so a light type the page never
  created cannot be made here: the error lists what can. Add other things in the source.
- The result carries `r3f`: the JSX for the new object. Tune it with `set_value`, then put the
  JSX into the right component. `get_changes` lists everything added, with JSX, under `added`.
- `remove_object` takes an object out to see or measure the scene without it. It returns the
  source location when known; delete the element there to remove it for good.

All of this is live only and gone after a reload. `reset_changes` puts added, removed and
re-shaded things back, and takes effects and shader patches out again.

## 4. Write it into the source

When the scene looks right, or when the developer says they changed something in the inspector:

1. `get_changes`. It lists every value that differs from what the page loaded with: object,
   path, original, current, and `source` (file, line, column, component, JSX prop) when known.
   It also lists `added` objects (with JSX), `removed` objects and replaced `shaders`: those
   are never written automatically, you put them into the source yourself. If everything is
   empty, say so and stop.
2. `apply_changes_to_code`. It writes every change that has a source location. The result has
   one entry per edit:
   - `applied`: written to the file by exact AST replacement. Nothing more to do.
   - `queued`: the server could not map it exactly (the value is computed, comes from a
     variable or a spread). Finish it yourself, see below.
   - `failed`: read `message` and report it.
   - `unmapped` (a count): changes on objects with no source location. Write those yourself
     from `get_changes`: find the element by the object's name, its type and its **original**
     value, then change only that value.
3. For each `queued` edit: `get_edit_context` first, always, then either `apply_edit` with
   `{ id, expression }` when the result is still one prop on that element, or edit the file
   with your own tools and call `mark_edit_done` with `{ id, status: "done", note }`.
   If it cannot or should not be applied: `mark_edit_done` with `status: "failed"` and a
   one-line reason. Never leave an edit unreported.
4. `list_pending_edits` again to confirm nothing is left queued.
5. Tell the developer, per change: file, prop, old value to new value.

An edit record looks like this. `line` is 1-based and `column` is 0-based; both point at the
`<` of the JSX element.

```json
{
  "id": "a1b2c3d4",
  "file": "/abs/src/Scene.tsx",
  "line": 28,
  "column": 6,
  "component": "Scene",
  "prop": "position",
  "oldValue": [4, 6, 2],
  "newValue": [4.5, 7, 2],
  "status": "queued",
  "message": "`position` is computed in code (`[x, 6, 2]`), not a literal."
}
```

### Choosing the expression for a queued edit

Read `message` and the context, then keep the developer's intent:

| Source looks like                               | Do this                                                                                                                                                                                                      |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `position={[x, 6, 2]}` and only y/z changed     | `apply_edit` with `expression: "[x, 7, 2]"` (keep the variable)                                                                                                                                              |
| `position={[x, 6, 2]}` and x changed too        | Find where `x` is defined. If it is a local constant used only here, change the constant with your own tools and `mark_edit_done`. If it is a prop or state, ask the user before replacing it with a number. |
| `intensity={dark ? 0.4 : 1.2}`                  | Change the branch that matches `oldValue`. If neither matches, ask.                                                                                                                                          |
| `position={LIGHT_POS}`                          | Edit the constant where it is declared, then `mark_edit_done`.                                                                                                                                               |
| `{...lightProps}` (prop comes from a spread)    | Edit the object the spread comes from. Only add an explicit prop after the spread if the object is shared and must not change.                                                                               |
| Value is animated in `useFrame` or by a library | The JSX prop is only the starting value. Tell the user; apply it only if they confirm.                                                                                                                       |

## 5. When the developer pastes a change list

The inspector has a **Copy for AI** button. It produces a message that starts with "I tuned my
three.js / React Three Fiber scene live in the Depthview inspector" and lists each change with
its file and line. That works without the MCP server. Treat the list as the task: for each
change open the file, find the element at that line (or by name, type and old value when there
is no file), and change only that value. The rules below apply the same way.

## React Three Fiber conventions

- Vectors are arrays: `position={[x, y, z]}`, `rotation={[x, y, z]}` in **radians**,
  `scale={[x, y, z]}` or one number when uniform.
- Keep readable constants: write `-Math.PI / 2`, not `-1.571`, when the original used `Math.PI`
  and that component did not change.
- Colours are strings: `color="#ffd8a8"`.
- Round new numbers to 3 decimals.
- Material props belong on the material element (`<meshStandardMaterial roughness={0.4} />`),
  light and camera props on the light/camera element. A `material.*` path is a prop of the
  material element; `uniform.<name>` is `uniforms-<name>-value` on a shader material, or the
  value in its `uniforms` object.
- A bare boolean prop means true (`castShadow`); write `castShadow={false}` to turn it off.
- In plain three.js (no JSX) the same values are assignments: `light.intensity = 1.4`,
  `mesh.position.set(x, y, z)`, `material.color.set('#ffd8a8')`.

## Rules

- **Never change unrelated code.** One edit changes one value. No reformatting, no renames,
  no import clean-up, no "while I am here" fixes.
- Keep formatting and comments exactly as they are. `apply_edit` does this for you; when you
  edit by hand, change only the characters of the value.
- Live values are the truth for what the developer sees; the source is the truth for what
  ships. Do not report a live change as done until it is in the source (or the developer says
  they only wanted to try it).
- Do not write a value into the source that you have not seen in `get_changes` or been given by
  the developer. Do not invent edits.
- If a value is driven by animation, scroll or state, the JSX prop is only its starting value.
  A live change may be overwritten on the next frame: if `get_object` shows the old value again
  right after `set_value`, check `get_animated_values` and say so instead of retrying.
- Leave the page as you found it: `set_time` `resume` after a pause, `set_viewport`
  `reset: true` after a resize or pixel-ratio test, `set_scroll` back where it was.
- Do not claim a performance gain without two measurements.
- Do not touch files outside the project, `node_modules`, or build output.
- If the element at `line`/`column` is not what the edit describes (the file changed since the
  page loaded), find the element by `component` and `prop`/`oldValue`. If it is ambiguous, ask.
- After source edits the page hot-reloads and object ids may change. Call `find_objects` again
  before the next `set_value`.

## Tools

| Tool                    | Use                                                               |
| ----------------------- | ----------------------------------------------------------------- |
| `get_status`            | Connected? Which page, what is selected, how many changes         |
| `open_preview`          | Open the page in a headless browser: work without the extension   |
| `close_preview`         | Close that browser                                                |
| `get_pairing_code`      | The code to type into the inspector (stdio mode only)             |
| `find_objects`          | Search the live scene                                             |
| `describe_scene`        | Scene scale, camera focus, camera, lights, counts: call first     |
| `get_object`            | All values of one object, editable paths, bounds, source          |
| `get_scene_snapshot`    | The whole scene tree as JSON (large; prefer `find_objects`)       |
| `take_screenshot`       | See the result: `site`, `scene`, inspector; `compare` for both    |
| `get_performance`       | Frame rate, frame time, draw calls, triangles, passes             |
| `get_resources`         | Textures, geometries, materials by GPU memory                     |
| `get_errors`            | Uncaught errors, console errors and warnings, failed shaders      |
| `get_lighting`          | Lights, shadow set-up, and the problems found                     |
| `get_animated_values`   | Which values the site's code drives over time or on scroll        |
| `get_camera_views`      | The view on load and per section: pose, hold, changed             |
| `set_camera_view`       | Set a view: frame an object, exact pose, or the developer's view  |
| `get_camera_path`       | Where the site camera is along the scroll                         |
| `edit_camera_path`      | Edit the scroll path: start, move/add/remove keys, preview        |
| `get_camera_path_edit`  | The edited path: keys, what changed, JSON and code                |
| `save_camera_path`      | Write the path into the project as camera-path.json               |
| `get_realism`           | Realism score, what is missing, and the current look              |
| `fix_realism`           | Apply the one-click realism fixes live                            |
| `set_look`              | Tune colour, world lighting, shadows, bevels, lens effects        |
| `set_surface`           | What one object is made of: a preset or single values             |
| `measure_look_cost`     | Frame time each part of the look costs                            |
| `lighten_look`          | Step the look down until the frame rate is back                   |
| `adapt_model`           | Fit the look to a new model; measure its size and grounding       |
| `compare_to_reference`  | Differences from a reference picture, with a fix for each         |
| `capture_reference`     | Read a reference site into a pack: page, type, colours, stops     |
| `match_reference`       | Match score of your page against the pack, per stop, with fixes   |
| `inspect_assets`        | The developer's models, textures, fonts: size, materials, loaders |
| `find_assets`           | Search free CC0 models, textures and lighting panoramas           |
| `import_asset`          | Download one into the project, with the code that loads it        |
| `create_site`           | Write a finished reference page into the project                  |
| `create_scene`          | Write a working starter scene into the project                    |
| `save_look`             | Write the look into the project as depthview-look.json            |
| `get_site_controls`     | Controls the site declares with depthviewControls                 |
| `set_site_control`      | Change one of the site's own controls live                        |
| `save_site_controls`    | Write changed control values back into the source                 |
| `get_shader`            | The GLSL that runs, with line numbers and uniforms                |
| `set_shader`            | Try a new shader live; compile errors come back                   |
| `patch_shader`          | Inject GLSL into a built-in material; returns onBeforeCompile     |
| `list_effects`          | Effect kinds, presets, and every uniform with its range           |
| `add_effect`            | Add particles, smoke, clouds, fog or a custom shader object       |
| `set_effect`            | Tune an effect: uniforms, count, blending, shader source          |
| `get_effect_code`       | The effect as an R3F component or three.js module                 |
| `audit_visuals`         | Find visual bugs from the set-up and the pixels of a frame        |
| `audit_camera_motion`   | Judge the scroll-driven camera: jumps, reversals, pacing, roll    |
| `diagnose`              | What is wrong with the page, in one call, worst first             |
| `audit_motion`          | Every object: alive at rest, no snaps, no jumps on scroll         |
| `review_site`           | Design review: a picture of every scroll stop and its faults      |
| `three_docs`            | three.js docs for the installed version; manual pages             |
| `get_guide`             | The reference guides, when the files cannot be read               |
| `set_value`             | Change one value on the live page                                 |
| `set_values`            | Change several values at once, one undo step                      |
| `add_object`            | Add a copy, a primitive, a group or a light; returns its JSX      |
| `remove_object`         | Take an object out of the live scene                              |
| `set_scroll`            | Scroll the site to a position                                     |
| `set_time`              | Hold, step or release the site's animation                        |
| `set_viewport`          | Resize the window, set the pixel ratio; `reset: true` to undo     |
| `select_object`         | Show the developer which object you mean                          |
| `undo_change`           | Take back the latest value change                                 |
| `reset_changes`         | Put everything back: values, objects, shaders                     |
| `get_changes`           | Everything that differs from the loaded page, with source info    |
| `apply_changes_to_code` | Write all value changes into the source                           |
| `list_pending_edits`    | Edits the server could not apply exactly                          |
| `get_edit_context`      | Source around a queued edit, and why it was queued                |
| `apply_edit`            | Apply a queued edit, optionally with your own expression          |
| `mark_edit_done`        | Report an edit you made with your own tools                       |
