# Building against a reference, in one go

The commonest brief is not "make a site". It is "make it like this one", with a link, and
often "here are my assets". This is the method for that brief: read the reference the way a
senior developer does, write down every decision before the first line of code, build every
layer once, then close the gap by measurement until it is small.

"One go" means **one request from the developer, many rounds inside it**. Nobody, human or
model, gets scroll timing, camera keys and a shader right blind. What makes it one go is that
you do the rounds yourself, with numbers, without handing a draft back.

What to expect, so that you can say it honestly at the end:

| Layer                                    | Reachable in one go | Why                                             |
| ---------------------------------------- | ------------------- | ----------------------------------------------- |
| Page: length, sections, type, colours    | 90 to 95            | All of it is measured on both sides             |
| Composition of each stop, copy placement | 85 to 90            | Measured per stop; the camera is tuned to it    |
| Light and grade                          | 85 to 90            | `compare_to_reference` gives the patch          |
| Motion: scroll link, idle life, reveals  | 75 to 85            | Presence is measured, timing is judged by eye   |
| Shaders, particles, the signature effect | 70 to 85            | Rebuilt from pictures; no tool reads their math |

A match of 85 from `match_reference` is the target. 100 is not a goal: it would mean a copy.

## 0. What belongs to whom

The reference teaches **structure and craft**: how long the page is, where copy sits, how big
the type is, how the camera moves, what kind of light. Those are free to learn from.

Its **words, pictures, models, videos, logo, brand name and licensed fonts** are its owner's.
The build uses the developer's own: their copy (or placeholder copy you write for their
brand), their assets (`inspect_assets`), a font they have the licence for. When the pack
lists a font, choose a free one of the same kind and proportions, and say which.

The one exception: the developer says the reference is their own site (a rebuild, a
migration). Then its content is theirs to reuse. Do not assume it; they say it.

## 1. Intake: three calls before any code

1. `capture_reference { url }`. 30 to 60 seconds. It returns the pack and a picture of every
   stop, and writes both to `.depthview/reference/<name>/`. If the site has a long intro or a
   loader, pass `wait: 10000`. If it comes back with a bot wall or an empty page, say so and
   ask the developer for screenshots at each section instead: put them in the project and use
   `compare_to_reference { file }` per stop for light and colour.
2. `inspect_assets { folder }` when the developer has assets. Every model's size, centre and
   lowest point, its materials, its animation clips, the loaders it needs.
3. `get_status`, and look at the project: plain three.js or React Three Fiber, the bundler,
   what is installed. Build in what the project has. An empty project: Vite and plain
   three.js, unless the developer named a framework.

No link, only a brief: skip to the `creative-direction` and `site-types` guides. The match
gate below is then replaced by the ten gates of `quality-loop` alone.

## 2. Read the pack like a developer

Do not start from the pictures alone. The pack says how the reference is made:

- **`page.screens`, `page.sections`, `scrollKind`.** A page of 6 screens with 5 sections is
  a document with a scene behind it. No sections, `nativeScroll: false`, a full-screen
  canvas: it is one stage driven by the wheel. These are different builds: the `site-types`
  guide has the recipe for each.
- **`page.stack`.** `three.js r…`, `gsap`, `lenis`: use the same kind of tools, in the
  versions the project has. `lenis` in the stack means the scroll is smoothed: without it
  your camera will feel abrupt at the same keys. The `page-craft` guide has the wiring.
- **`page.assets`.** `.glb` files say the subject is a model (and how heavy). No model and a
  canvas: it is shaders, particles or geometry made in code. `.mp4` over 2 MB with little
  else: the "3D" is a video scrubbed by the scroll, and the honest rebuild is real 3D with
  the developer's model, or the same video technique with their footage. `.ktx2` and
  `draco`: it is compressed, so yours should be too.
- **`scene`** (three.js sites): draw calls, triangles, light count, renderer. This is the
  budget the reference runs on. If it draws 40 calls and yours draws 400, yours is built
  wrong even when it looks the same.
- **`stops[].camera`**: where the reference's own camera is at each stop, with its fov. On
  a three.js site this is the camera journey, already measured. Scale it to your scene's
  size (their position ÷ their scene radius × yours).
- **`stops[].copy`**: where each block of copy sits, as shares of the window, with its size.
- **`stops[].restMotion`**: above 0.004 the frame moves while nothing is touched.
- **`phone`**: the type sizes and the page length change on a phone. Build to both.

Then look at the pictures in order and name, in one line each: the subject, the signature
moment (the stop a visitor would describe to a friend), and what changes between each pair
of stops (the camera, the light, the subject itself, the colour of the world).

## 3. The build sheet: every decision, once

Write the sheet before code, and keep it at
`.depthview/reference/<name>/build-sheet.md` so that it survives a long session. The first
half is the page, taken straight from the pack:

```css
:root {
  --bg: #0e1018; /* page.colours.background */
  --ink: #f2efe8; /* page.colours.text */
  --accent: #dcaa5a; /* page.colours.accent */
  /* display: 11.1vw on desktop (160 px at 1440), 15.4vw on the phone pass */
  --display: clamp(3.2rem, 11.1vw, 12rem);
  --body: 1rem; /* 16 px, line height 1.5 */
}
```

Section heights go in as `svh` from `page.sections[].height` (1.2 screens = `120svh`), in
the pack's order. The second half is one row per stop:

| Stop | Frame shows            | Camera (pos, look-at, fov)     | Subject in frame       | Copy block (x, y, w, size) | Colours of frame   | Moves at rest | Into the next stop     |
| ---- | ---------------------- | ------------------------------ | ---------------------- | -------------------------- | ------------------ | ------------- | ---------------------- |
| 0%   | whole bottle, lit warm | [0, 1.1, 6.2] → [0, 1, 0], 32° | right third, 60 % tall | 0.08, 0.40, 0.30, 11vw     | #0e1018 85 %, gold | slow turn     | camera pushes in, 1.2s |
| 25%  | the cap, close         | [0.8, 2.3, 1.9] → [0, 2.2, 0]  | centre, fills frame    | 0.62, 0.55, 0.28, 2.2vw    | …                  | dust drifts   | orbit to the back      |

Fill every cell. A cell you cannot fill is a question to answer from the pictures now, not
in round five.

**A camera from a picture**, when the pack has no camera (not a three.js site, or a scene
that could not be read). Three numbers do it:

- Distance: `d = (subjectHeight / 2) / tan(fov / 2) / share`, where `share` is how much of
  the frame's height the subject fills (0.6 for "60 % tall"). Product sites use a fov of 25°
  to 35°; a wide, dramatic frame 45° to 60°.
- Side: the subject is not moved off centre by turning the camera (that shows its other
  face). It is shifted with `camera.setViewOffset(w, h, -shift * 0.25 * w, 0, w, h)`, with
  `shift` 1 for the right third and −1 for the left (the `site-build` guide, step 6).
- Angle: looking down on it, level, or up at it; front, three-quarter or side. Read it from
  which faces of the subject are visible.

## 4. Build every layer once, in the order the eye reads them

The order is the order of what costs most when it is wrong. Do not polish a layer before
the next one exists: a perfect bottle on a page of the wrong length scores 40.

1. **The frame of the page**: the sections at their heights, the navigation, the fixed
   canvas, the type at its sizes, the colours. With placeholder copy for the developer's
   brand in every block, placed from `stops[].copy`. (`page-craft`.) This alone is 30 % of
   the score and takes a tenth of the time.
2. **The scene, blocked out with the real assets**: the developer's model at the scale and
   centre `inspect_assets` measured, its loaders, a studio environment. No model: a
   blockout of the right proportions now, the modelled subject in step 5. (`modeling`.)
3. **One camera key per stop** from the sheet, a curve between them, damped, driven by the
   one scroll value the page uses. (`site-build` for the scroll camera.)
4. **Light and colour per stop**: background, fog and environment from the frame's colours;
   the rig from the `lighting` guide for the subject's material.
5. **The subject and its materials**, to the level the reference shows.
6. **Motion**: idle life where `restMotion` says so, copy reveals, the transition written in
   the sheet's last column. (`page-craft`, `transitions`.)
7. **The signature effect**: the shader, the particles, the morph. (`effects-cookbook`,
   `shaders`, `particles`, `transitions`.)
8. **Loader and reveal, then the phone layout** from the pack's `phone` block.

Then start the dev server, `open_preview { url, width: 1440, height: 900 }`, `get_errors`.

## 5. The loop: match, fix the most costly thing, match again

`match_reference` measures your page at the reference's stops and returns the score, each
stop's parts, and the differences with what each costs in points. One round:

1. `match_reference`. Read `differences` from the top.
2. **Page-level differences first** (`where: "page"`): length, sections, type, colours. Every
   stop depends on them: a page that is 4 screens against 6 puts a different section at
   every percent, and no stop can match until that is fixed.
3. Then the weakest stop. Look at its two pictures side by side, read its `parts`:
   - `structure` low, `layout` fine: same things in frame, different shape. The subject's
     size in frame or the camera angle.
   - `layout` low: the weight of the frame is elsewhere. View offset, or the wrong side.
   - `colour` low: the background, the accent, or a tint over everything (environment).
   - `tone` low: exposure, or how dark the dark side is. `compare_to_reference { file:
".depthview/reference/<name>/desktop-040.jpg" }` at that stop gives a `set_look` patch.
   - `copy` low: the block is in another part of the frame, or missing, or there where the
     reference has none.
4. Try the fix live where a value can do it (`set_value`, `set_camera_view`, `set_look`),
   check the picture, then **write it into the source**. `match_reference` reloads the page.
5. `open_preview` again, `match_reference` again. `change` says what the round was worth.

Rules of the loop:

- One kind of change per round, or you cannot tell what moved the score.
- A fix that raises one stop and lowers two is not a fix: page-level numbers are shared.
- `stalled: true` (three rounds, no movement) means the difference is structural: the
  subject itself, a layer that is missing, a camera on the wrong side. Stop tuning numbers,
  name it from the pictures, rebuild that part.
- Eight rounds is a normal budget. Past twelve, hand over with the honest report of
  section 7: what is left is usually something only the developer's assets can close.
- Then `match_reference { phone: true }`, and the same for the phone layout.

## 6. What the score cannot see

Structure, layout, colour, tone, copy and the page are measured. These are not, and they
are where a jury looks. At 85, go through them with the pictures side by side:

- **Materials.** Does the metal read as metal and the glass as glass, as in the reference?
  Roughness, the environment mirrored in it, the highlight's shape.
- **Shader detail.** Grain, noise scale, the width of an edge glow, the density of
  particles. Match scale first, then speed, then colour.
- **Motion timing.** Scroll both at the same speed: does the camera arrive when the copy
  does? Is the damping as heavy? `audit_camera_motion` and `audit_motion` measure yours;
  the reference you judge by eye. A good default when you cannot tell: damping that settles
  in 0.8 to 1.2 seconds, reveals of 0.8 to 1.2 seconds with an ease-out, 60 to 100 ms
  between lines.
- **Transitions between stops.** The pack has the stops, not the way between them. If the
  reference does something there (a wipe, a morph, a cut), capture those percents too:
  `capture_reference { url, name, stops: [20, 25, 30, 35, 40] }` under another name.
- **Sound, the cursor, hover states, the loader.** `page.features` says which exist.

## 7. Then the gates, then an honest handover

A page that matches can still be broken, slow or soft. Run the `quality-loop` gates: errors,
sharpness and edges, light, the review of every stop, camera and motion, frame rate, phone.
Fix what fails; then one last `match_reference`, because a gate fix can move a stop.

Hand over with:

- The match score, the score per stop, and the phone score.
- The reference picture and yours for every stop, side by side.
- What is not matched, by name, and why: "the liquid shader is simpler: theirs refracts the
  scene, mine tints it", "their model has engraved text; yours has none to engrave".
- What was replaced on purpose: the copy, the typeface (and which free one), the model.
- What only the developer can close: assets, licensed fonts, brand photography.
- The offer: the views of each section can be placed by hand in the Depthview extension.

Never say "identical" or "pixel-perfect". Say the number and show the pictures.
