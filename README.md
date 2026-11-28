# Depthview: the three.js MCP for Claude Code

**Website: [depthview-website.vercel.app](https://depthview-website.vercel.app/)**

The Claude Code plugin for [Depthview](https://www.npmjs.com/package/depthview-mcp): the MCP
server and the skill that teaches Claude to build, light, review and tune three.js /
React Three Fiber sites, with or without the Depthview Chrome extension.

```text
/plugin marketplace add himavamsi12/depthview-threejs-mcp
/plugin install depthview@depthview
```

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

*Arrives with `depthview-mcp` 0.6.0. npm has 0.5.1 today.*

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

*Arrives with 0.6.0.* One post pass turns a realistic scene into a stylised one: pixels with
an ordered dither, or flat bands with an ink line. It snaps brightness and keeps hue, so the
scene's own colours become the palette.

| Before | Pixel and dither | Flat bands and ink |
| ------ | ---------------- | ------------------ |
| ![The product page as built: glass, brass, soft light](docs/realism-built.jpg) | ![The same frame in blocks of four pixels with a dither pattern](docs/look-pixel.jpg) | ![The same frame in flat bands of colour with a dark outline](docs/look-poster.jpg) |

## Is it finished? A score, not an opinion

*Arrives with 0.6.0.* `scripts/score-site.mjs <url>` runs the tools on a page and checks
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
