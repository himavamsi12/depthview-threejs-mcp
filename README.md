# Depthview: the three.js MCP for Claude Code

**Website: [depthview-website.vercel.app](https://depthview-website.vercel.app/)**

The Claude Code plugin for [Depthview](https://www.npmjs.com/package/depthview-mcp): the MCP
server and the skill that teaches Claude to build, light, review and tune three.js /
React Three Fiber sites, with or without the Depthview Chrome extension.

```text
/plugin marketplace add himavamsi12/depthview-threejs-mcp
/plugin install depthview@depthview
```

## Radio Island: a Blender film, rebuilt live in three.js

A radio hut on an island in a lake, in autumn rain and in snow. **No model files, no image files.**
Every plank, tree, stone and neon letter is built by JavaScript when the page opens, and the camera
circles it live.

![Radio Island in autumn rain: a small hut with a red RADIO sign on a grassy island, mirrored in a dark lake](docs/radio-rain.jpg)

![Radio Island in snow: the same island at blue hour, bare trees and firs in the mist](docs/radio-snow.jpg)

### Next to the film

The look was designed first as a Blender film. Then every shape, material and lamp was written
again in code and compared with the film, frame by frame.

| Blender, 60 to 100 seconds a frame¹ | three.js, 60 frames a second² |
| ----------------------------------- | ------------------------------ |
| ![Blender: the island in rain](docs/radio-blender-rain.jpg) | ![three.js: the same moment in rain](docs/radio-threejs-rain.jpg) |
| ![Blender: the island in snow](docs/radio-blender-snow.jpg) | ![three.js: the same moment in snow](docs/radio-threejs-snow.jpg) |

<sub>¹ On two CPU cores, no graphics card. ² At 2047 × 1125, on one laptop.</sub>

### How it is built

| 1. Shapes | 2. Light and materials |
| --------- | ---------------------- |
| ![The whole scene in plain grey](docs/radio-step-1-shapes.jpg) | ![The scene with coloured materials and lamp light, black sky and water](docs/radio-step-2-light.jpg) |
| The hut is made of boxes and tubes. Trees grow toward random points in their crown. Stones are spheres cut by random planes. | Paint, wood, tin and stone are noise in the shader. The light of 15 lamps is worked out once, at the start. |

| 3. Sky, fog and water | 4. Glow and weather |
| --------------------- | ------------------- |
| ![The scene with a night sky, mist and a mirroring lake](docs/radio-step-3-air-water.jpg) | ![The finished picture with neon glow, rain and falling leaves](docs/radio-step-4-weather.jpg) |
| Far things fade into the colour of the sky behind them. The lake mirrors a second, lighter drawing of the scene. | Neon glow, the colour curve, then rain and leaves over the picture. |

It holds up close, because it is real geometry:

| Rain | Snow |
| ---- | ---- |
| ![Close to the hut in the rain: planks, ivy, books in the lit window](docs/radio-close-rain.jpg) | ![Close to the hut in the snow: tin roof, neon tubes, a barrel](docs/radio-close-snow.jpg) |

| | |
| - | - |
| Whole download | **772 KB**: 101 KB of code and 671 KB of three.js (203 KB compressed) |
| Triangles per frame | 3.3 million in rain, 1.5 million in snow |
| Far forest | 1,400 trees and bushes in one draw call: flat pictures taken from 8 sides |

Radio Island was built with Claude in plain three.js, without the Depthview tools. Its method is
now in the skill below, step by step:
[radio-island.md](plugins/claude-code/skills/threejs-boost/references/radio-island.md).

## New skill: `threejs-boost`

For the 3D site you already have: **the same picture for less work.** Claude measures what the page
really costs, draws less, loads less, fakes what is expensive, and checks that the look did not
change.

```text
My three.js site heats up the laptop. Make it lighter without changing how it looks.
```

It comes with two scripts, no packages needed:

- `measure.mjs` counts the frames, pixels and GPU time a page really uses. 60 fps alone does not
  tell you whether a page is light.
- `boost.js` goes in front of any WebGL page, with no change to its code.

A plain test page (40 lit objects, 2× screen) before and after `boost.js`:

| | Before | After |
| - | ------ | ----- |
| Frames drawn per second | 60 | 30, and 60 while you touch it |
| Pixels drawn per second | 15.4 million | **4.3 million (72 % less)** |
| Scrolled out of view | still 60 | **0** |
| Picture changed | – | 0.01 % |

One simple page in headless Chrome, so read it as a check, not as a promise for every site.
Details: [threejs-boost](plugins/claude-code/skills/threejs-boost/SKILL.md).

## New: cinematic, footage-led sites

> Ships with `depthview-mcp` 0.8.0. Until that version is on npm, the plugin still runs 0.7.0
> and these tools are not available yet.

Many landing pages that look award level are not 3D scenes the visitor flies through. They are
**footage-led**: a few short clips and stills (the *plates*) drawn through one live colour
grade with film grain and halation, one clip scrubbed by scroll at the signature moment, and
big editorial type that rises line by line. Paid site builders sell this look. Depthview now
builds it from a plain prompt, for free: the plates are rendered from the project's own
three.js scene on your machine.

### Before and after

| | Before (0.7.0) | After (0.8.0) |
| --- | --- | --- |
| Kinds of page | 3D scene pages (product, journey, world…) | Also footage-led pages, graded live |
| Where the pictures come from | The live scene only | Plates: baked from the three.js scene, your own clips, or generated with your own key |
| New tools | — | `render_plate` (bake a shot to video, free), `encode_media` (bring a clip in), `generate_media` (optional, your `FAL_KEY`) |
| `create_site` templates | `product-site` | `product-site`, **`cinematic-site`** |
| Colour | A last pass with vignette and grain | A full grade per section: lift/gamma/gain, three-tone brand palette, halation, lens fringe, grain, vignette, a cursor lens (halftone, dither, thermal, negative) |
| Cuts between sections | — | A light-first dissolve that blends plate and grade together (no ghosting) |
| Scroll-scrubbed video | — | Clips encoded with a key frame every 6 frames, eased to scroll: no stepping |
| How Claude starts | Decides the idea, then builds | Writes `BRIEF.md` first: every section's copy, plate, look and lens, plus a shot list |
| Guide | — | `cinematic-media`: the brief, the shot list, the grade in numbers, type, motion, gates |

### The grade: one baked plate, before and after

The left picture is a frame exactly as `render_plate` baked it from the three.js scene: clean,
no grade. The right one is the same plate on the page, graded live, with type and frame.

| Before: the raw plate | After: graded, on the page |
| --- | --- |
| ![Before: the raw baked render of a perfume bottle, flat and clean](docs/cine-plate-raw.jpg) | ![After: the same plate graded with deeper blacks, warm halation and grain, under the headline "Night, distilled."](docs/cine-hero.jpg) |

### The scrubbed reveal

One 5-second shot, baked with `render_plate { kind: "scrub" }` and tied to scroll. It opens
as a silhouette and ends on the brass cap; captions change at each beat.

| Start of the scroll | Middle | Next chapter |
| --- | --- | --- |
| ![The bottle as a dark silhouette: "It begins as a silhouette."](docs/cine-scrub-1.jpg) | ![The light reaches the glass: "Then the light finds the glass."](docs/cine-scrub-3.jpg) | ![Close on the brass cap: "And settles on the brass."](docs/cine-detail.jpg) |

Glass cards over a detail loop, with a softer film look:

![Three glass cards for the notes over a looping close-up of the cap](docs/cine-spec.jpg)

### Try it

```text
Make a cinematic landing page for a small coffee roaster: dark, warm, film grain,
a scroll-scrubbed shot of beans pouring at the top.
```

Claude writes the brief, runs `create_site { template: "cinematic-site" }`, rewrites the
scene's subject and shots, bakes every plate with `render_plate`, then reviews desktop and
phone. Baking needs [ffmpeg](https://ffmpeg.org/download.html). Four plates at 1920 × 1080
took about 2 minutes on a laptop. With baked plates, the page above costs 2 draw calls.

## Same brief, with and without the skill

Six builds by Claude Fable 5.2 (`claude -p`, no human in the loop). Each brief was built
twice in a fresh Vite + three.js folder: once with the same tools and no Depthview, once
with the Depthview MCP and skill. All six pages were then scored by the same script (eight
gates: errors, review, camera, motion, draw calls, triangles, texture memory, page). One run
per brief, so read this as a sample, not a benchmark.

| Brief | Gates passed (without / with) | Triangles (without / with) | Build time (without / with) |
| ----- | ----------------------------- | -------------------------- | --------------------------- |
| A gin page in the style of a reference site | 7/8 / **8/8** | 182 k / **50 k** | **11** / 23 min |
| An outdoor brand with a living landscape | 5/8 / 5/8 | 2.08 M / **986 k** | 16 / **12** min |
| An abstract hero for an AI company | 5/8 / **6/8** | **10 k** / 81 k | **4** / 5 min |

All six ran at 60 fps.

**1. "Build me a page like this one, for my own gin."** The reference is a dark, warm
perfume page (left). With the skill, Claude captured it first (`capture_reference`), wrote a
build sheet, and closed the gap with `match_reference` until it stopped moving: the page
scores **84** against the reference on desktop, against **75** without the skill. It took
twice as long to get there. On a phone the two are close (74 with, 78 without): the skill's
loop matched desktop only, the next thing to fix.

| Reference | Without the skill (75) | With the skill (84) |
| --------- | ---------------------- | ------------------- |
| ![The reference: a dark, warm perfume page](docs/ab-reference-noctua.jpg) | ![Without: a teal bottle on a dark stage](docs/ab-reference-product-base.jpg) | ![With: a dark warm stage, copper light, the bottle framed as in the reference](docs/ab-reference-product-skill.jpg) |

**2. "A living landscape: hills, grass in the wind, a lake, low evening sun."** Both pass
five gates; both still have copy that cannot be read over the picture. Without the skill
the page also has a hard line across the frame and twice the triangles.

| Without the skill | With the skill |
| ----------------- | -------------- |
| ![Without: a stylised valley with a lake and grass, 2 million triangles](docs/ab-world-landing-base.jpg) | ![With: hills in evening haze, a lake and a path through grass, under 1 million triangles](docs/ab-world-landing-skill.jpg) |

**3. "Something abstract that feels like computation. One screen."** Without the skill the
page logs errors at load; with it, none.

| Without the skill | With the skill |
| ----------------- | -------------- |
| ![Without: orange paths through a wire grid](docs/ab-abstract-hero-base.jpg) | ![With: a grid of nodes, some glowing, beside a serif headline](docs/ab-abstract-hero-skill.jpg) |

## What the review changes

A 3D scroll site was built with no tools and checked only by eye. Then Claude ran the
Depthview MCP on it (`review_site`, `audit_visuals`, `audit_camera_motion`,
`get_performance`) and fixed what was measured. Left is before, right is after.

**1. The headline could not be read over the sun shafts.** The one fault the review rated
high, and it was missed by eye: the headline measured 1.6:1 against the water behind it, the
small label 1.2:1. Fix: the sun moved to the right of the frame, the water darkens away from
it, and a faint shade sits behind the copy.

| Before | After |
| ------ | ----- |
| ![Before: a white headline over pale, bright sun shafts](docs/review-hero-before.jpg) | ![After: the sun shafts fall on the right, the headline sits on darker water](docs/review-hero-after.jpg) |

**2. Jagged, pixelated edges.** The most common reason a three.js page looks cheap on a
laptop or a phone. `audit_visuals` measured the drawn frame and named it: *"The canvas is
drawn at 50% of the screen's resolution and stretched: drawing buffer 1440 × 900 on a 2×
screen, needs 2880 × 1800"*, with the fix for the source:
`renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))`, the same on the composer,
and `samples: 4` on its render target. A second audit confirmed it: edges with no in-between
pixel fell from 40% to 16%.

Same detail of both frames, at screen resolution:

| Before | After |
| ------ | ----- |
| ![Before: the edge of the glass is a staircase and the flutes of the cap break into blocks](docs/edges-before.jpg) | ![After: a clean edge line and even flutes](docs/edges-after.jpg) |

The whole frame:

| Before | After |
| ------ | ----- |
| ![Before: the cap close-up, drawn at half resolution](docs/edges-whole-before.jpg) | ![After: the same frame at full resolution with multisampling](docs/edges-whole-after.jpg) |

The same audit also found a colour texture not marked sRGB, and that was fixed too.


## Effects by name

Ask the agent for "a portal", "a chrome blob", "make it burn away". Fifteen ready shader
effects are added to the live page in one call each, tuned by their uniforms, then written
out as a React Three Fiber component or a three.js module. Every one was compiled and looked
at on a real page before it shipped.

The same test scene, before and after one `add_effect` call:

| Before | `portal` | `metaballs` |
| ------ | -------- | ----------- |
| ![A plain test scene: a cube and a sphere on a floor](docs/fx-plain.jpg) | ![The same scene with a swirling portal ring](docs/fx-portal.jpg) | ![The same scene with blue blobs that melt into each other](docs/fx-metaballs.jpg) |

| `liquid-metal` | `iridescent` | `dissolve` |
| -------------- | ------------ | ---------- |
| ![A chrome blob reflecting a studio](docs/fx-liquid-metal.jpg) | ![A soap-film bubble round the objects](docs/fx-iridescent.jpg) | ![A sphere burning away along a glowing edge](docs/fx-dissolve.jpg) |

Also `point-wave`, `gradient-mesh`, `flame`, `caustics`, `star`, `nebula`, `grid`,
`ring-pulse`, `toon` and `electric`. The `effects-cookbook` guide maps what a developer asks
for to the effect to start from, and gives the patch for putting a look on their own model.

## A drawn look instead of a lit one

One post pass turns a realistic scene into a stylised one: pixels with
an ordered dither, or flat bands with an ink line. It snaps brightness and keeps hue, so the
scene's own colours become the palette.

| Before | Pixel and dither | Flat bands and ink |
| ------ | ---------------- | ------------------ |
| ![The product page as built: glass, brass, soft light](docs/realism-built.jpg) | ![The same frame in blocks of four pixels with a dither pattern](docs/look-pixel.jpg) | ![The same frame in flat bands of colour with a dark outline](docs/look-poster.jpg) |

## Is it finished? A score, not an opinion

`scripts/score-site.mjs <url>` runs the tools on a page and checks
eight gates. The two reference sites built with the skill, and three pages that should fail:

```text
Noctua (reference)        8 of 8 gates passed
Abyssal (reference)       8 of 8 gates passed
Old starter scene         7 of 8    FAIL review: a hard horizontal line crosses the frame
Deliberate-bugs page      4 of 7    FAIL diagnose: canvas drawn at 50% resolution, texture too small,
                                         NaN in a transform, depth range 1,000,000,000 : 1 ...
Canvas with no size       3 of 6    FAIL diagnose: the canvas has no size on the page
```

Behind it are two new tools:

- **`diagnose`**: one call for "it does not work". Page and canvas, three.js and scene,
  errors and failed shaders, the drawn frame, frame cost, memory, lights, design; findings
  worst first, each with its fix. With no scene at all it says why.
- **`audit_motion`**: follows every object at rest and down the scroll. Finds a scene with
  nothing alive in it, an object that snaps from one place to another, one that jumps at a
  point of the scroll, and animation nobody can see.

**WebGPU scenes** are read too: on bruno-simon.com (three.js r187, `WebGPURenderer`) the
tools read 817 objects and measured 255 draw calls. The realism look, effects and shader
tools need `WebGLRenderer` and say so on a WebGPU page.

## Realism

Good render settings are not a good picture. The scene on the left has tone mapping, studio
lighting, soft shadows and bevels in place, and scores 97 out of 100 on the render check. It
is still a block on a cylinder with a hard horizon line.

The skill now carries the method that makes the difference, and `review_site` measures what
the render check cannot. On the right is a product page Claude built from an empty folder
with it: plain three.js, no model files.

| Render settings in order | Built with the method |
| ------------------------ | --------------------- |
| ![A brushed block on a grey cylinder, a flat grey floor ending in a hard line](docs/realism-starter.jpg) | ![A glass perfume bottle with amber liquid and a fluted brass cap on a stone plinth](docs/realism-built.jpg) |

What changed between the two:

- **A subject, modelled in code.** A bevelled glass block, a liquid inside it, a brass cap
  with 120 flutes cut into it, a foil label drawn on a canvas.
- **A studio to reflect.** Glass and metal show only their surroundings: a dark room with a
  few bright panels, placed like soft boxes.
- **No horizon.** Fog in the background colour, a glow behind the subject, a pool of light on
  the floor, a contact shadow.
- **Three materials that differ:** clear glass, polished brass, rough stone.
- **A page around it:** type chosen for the brand, copy on the calm side of the frame, one
  camera view per section.

![Close on the brass cap: every flute catches a line of light](docs/realism-detail.jpg)

## The extension

Claude does the making through the MCP server. The Depthview Chrome extension is where you
place things by hand: the view each section of the page shows, and how the camera flows
between them. Claude reads what you placed and writes it into your code.

![Depthview on a live site: the free camera looks at the site's own camera and scene](docs/real-site-scene.png)

A real site opened in Depthview: the yellow frustum is the site's own camera, seen from a free
camera, with the selected object's material, textures and shader uniforms on the right.

| Scroll camera path | Through the site camera |
| ------------------ | ----------------------- |
| ![Editing the scroll camera path: a key per scroll position, with handles for the camera and what it looks at](docs/camera-path.png) | ![The same path previewed through the site's camera](docs/site-camera-view.png) |

![Selecting an object in the scene tree and moving it with the gizmo](docs/live-edit.png)

Pick an object in the view or the tree, move it with the gizmo, change its values, then let
Claude write the result into the source.

The site in the first picture belongs to its owner and is shown only to illustrate the
inspector at work.

## Without the plugin

In any MCP client:

```bash
npx depthview-mcp init     # adds the server to .mcp.json and the skill to .claude/skills/
```

- Plugin details and slash commands: [plugins/claude-code](plugins/claude-code/README.md)
- The server and its tools: [depthview-mcp on npm](https://www.npmjs.com/package/depthview-mcp)
- Writing changes back to your source: [depthview-r3f-bridge on npm](https://www.npmjs.com/package/depthview-r3f-bridge)
- [Privacy policy](PRIVACY.md)

Issues and questions: open one here.
