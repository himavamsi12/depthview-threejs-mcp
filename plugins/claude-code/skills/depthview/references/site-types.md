# Which kind of site is this? Ten kinds and the build for each

"A 3D website" is ten different builds. A product page, a studio portfolio and a wheel-driven
world share a renderer and almost nothing else: the structure of the page, what the 3D is
for, where the effort goes and what breaks are different in each. Decide the kind first.
Building a portfolio with the method for a product page is the commonest way to a page that
is correct and wrong.

## Telling the kind

From a brief: what is the visitor there to do? Want one thing (product), judge someone's
work (portfolio, studio), understand an offer and sign up (software), follow a story
(editorial), choose options (configurator), wander (world), read numbers (data), feel a
moment (campaign).

From a reference pack (`capture_reference`), the facts decide it:

| The pack says                                                       | It is                   |
| ------------------------------------------------------------------- | ----------------------- |
| 4 to 7 sections, full-screen canvas, one model in `assets`          | Product page (1)        |
| `nativeScroll: false`, no sections, full-screen canvas              | Stage or world (2, 7)   |
| Many pictures, a canvas, sections that are grids, several pages     | Studio or portfolio (3) |
| Long page (8+ screens), canvas only in the first screen or two      | Software landing (4)    |
| Long page, big type, pinned sections, pictures and video            | Editorial story (5)     |
| One screen or two, controls on the page, a model                    | Configurator (6)        |
| A canvas with a globe, a map, many points; numbers in the copy      | Data (8)                |
| Large video files, little else, a countdown or a date               | Campaign (9)            |
| One or two screens, a name as the headline, a list of links or work | Personal (10)           |

Mixed sites exist. Take the kind of the first two screens for the build and borrow sections
from the others.

## What is the same in all ten

- One canvas, fixed behind the page (or one stage), one renderer, one render loop.
- One scroll value, 0 to 1, read once a frame; the scene and the page both follow it.
- Type and colour as CSS variables, the same values in the scene.
- The ten gates of the `quality-loop` guide, and the phone.
- The page works with the 3D switched off: copy readable, links reachable.

## 1. Product page

One object, shown off. A launch, a bottle, a watch, a device, a shoe.

- **Structure:** 4 to 6 sections of 100 to 120svh: the whole, a detail, the back or inside,
  a feature, the call to action. Copy on the side away from the subject.
- **The 3D is for:** desire. Material, light, the turn that shows the shape.
- **Signature moments:** it comes apart into its parts; light passes through it; the
  material changes with the scroll; it lands on the plinth in the last section.
- **Effort:** 50 % subject and materials, 25 % light, 15 % camera, 10 % page.
- **Budget:** 20 to 60 draw calls, under 300,000 triangles, one model under 5 MB.
- **Breaks on:** a subject that is a primitive, one material everywhere, copy over the
  subject, a horizon line. `create_site` writes this kind; the `site-build` guide is its
  method, step by step.

## 2. Scroll journey through a place

The camera travels: down into the sea, along a road, through a building, across a planet.

- **Structure:** 5 to 8 stations on one long path, 500 to 900svh in all. Copy appears at a
  station and leaves before the next. Often a readout that follows the scroll (depth,
  distance, year).
- **The 3D is for:** the sense of going somewhere. The world changes: colour, fog, light,
  what lives there.
- **Signature moments:** breaking through a surface (water, cloud, a wall); a reveal of
  scale; the world turning from day to night under the scroll.
- **Effort:** 35 % world and atmosphere, 30 % camera path, 20 % what is at each station,
  15 % page.
- **Build notes:** the path is a `CatmullRomCurve3` with a separate look-at curve; fog in
  the colour of the background hides the far end and saves the far geometry; things are
  placed along the path and shown only near their station; one function computes the
  readout and the scene from the same scroll value. Keep the speed even: stations evenly
  spaced along the curve's length, not its parameter (`getPointAt`, not `getPoint`).
- **Breaks on:** a camera that whips at a bend (`audit_camera_motion`), everything visible
  from the start, popping when objects appear (fade them in over distance).

## 3. Studio, agency or portfolio

Someone's work, to be judged. Several pages: home, work, a case study, about, contact.

- **Structure:** a short hero, then a list or grid of projects, each a picture or a video;
  case-study pages that are long, editorial and mostly pictures. Page transitions matter
  more than any single scene.
- **The 3D is for:** the touch. Pictures are planes in WebGL that bend with the scroll
  speed, ripple under the pointer, and grow into the next page's hero.
- **Signature moments:** the thumbnail that becomes the case-study header without a cut; a
  list where the hovered project's picture follows the pointer through a shader; type that
  the scene distorts.
- **Effort:** 40 % page, type and layout, 25 % transitions between pages, 25 % the image
  shader, 10 % the hero scene.
- **Build notes:** the DOM keeps the real `<img>` (for layout, loading and screen readers)
  at `opacity: 0`; a plane per image copies its rectangle every frame (`transitions`
  guide, "The page changes"); an orthographic or fitted perspective camera so that one
  unit is one pixel; scroll speed goes into a uniform. The canvas stays mounted across
  routes. `page-craft` has the page transitions.
- **Breaks on:** planes a frame behind their DOM boxes (read the same scroll value in the
  same frame), pictures blurred by a texture smaller than the plane, a site that is all
  effect and no work.

## 4. Software or technology landing page

An offer to understand, then a sign-up. Long, mostly page, 3D as an accent.

- **Structure:** hero with one abstract scene, then 8 to 12 screens of ordinary sections:
  logos, three features, a product shot, numbers, quotes, pricing, a last call to action.
- **The 3D is for:** making an invisible product feel like something: computation, a
  network, speed, security. Often no object to show.
- **Signature moments:** a field of points that resolves into the logo; a shader gradient
  that answers the pointer; a mesh of nodes whose traffic follows the copy.
- **Effort:** 55 % page (it is most of the screens), 30 % the hero scene, 15 % small 3D or
  shader accents further down.
- **Build notes:** the canvas covers the hero only, or is fixed and fades out after it;
  stop the render loop when it is off screen (`IntersectionObserver`), or the page pays
  for it all the way down. Sections below get CSS and SVG motion, not WebGL. The headline
  must be readable at once: the scene is behind and beside it, at low contrast.
- **Breaks on:** a spinning primitive as the idea, a hero that takes 4 seconds to appear
  on a page whose job is conversion, a canvas that renders 10 screens after it left.

## 5. Brand story or editorial

A story told in chapters: a founder, a process, an origin, a report.

- **Structure:** chapters with a number and a title, very large type, pinned sections where
  the content changes while the page holds, pictures and video between them. 8 to 15
  screens.
- **The 3D is for:** the chapters' breathing space: an object per chapter, or a material
  that carries through (paper, liquid, fabric), or nothing at all in most of them.
- **Signature moments:** a pinned section where a line of text is read word by word with
  the scroll; a horizontal run of pictures inside a vertical page; the chapter number
  itself becoming the scene.
- **Effort:** 60 % type, layout and pinned sections, 25 % pictures and their motion, 15 %
  3D.
- **Build notes:** `position: sticky` does most pins without a library; a horizontal run
  is a tall section with a sticky child translated by the scroll progress of its parent;
  line-by-line reveals with SplitText (`page-craft`).
- **Breaks on:** scroll-jacking that fights the reader, type too large for a phone, chapters
  that all move the same way.

## 6. Configurator or product viewer

The visitor chooses: colour, material, parts. One or two screens.

- **Structure:** the model in most of the window, a panel of options, a price or a summary.
  The visitor turns the model themselves.
- **The 3D is for:** truth. It must look like what they will receive.
- **Signature moments:** the material changing with a wipe across the surface, not a cut;
  parts that slide out to show an option; hotspots that fly the camera to a detail.
- **Effort:** 45 % model and material variants, 25 % interaction and camera, 20 % interface,
  10 % light.
- **Build notes:** `OrbitControls` with damping, limits on polar angle and distance, no
  panning; materials swapped by changing properties on shared materials (never new
  materials per click); variants as named nodes shown or hidden; the camera flies to a
  hotspot along an arc, not through the model; state in the URL so that a choice can be
  shared. Neutral tone mapping when brand colours must be exact.
- **Breaks on:** controls that fight the page scroll on a phone (`touch-action`), colours
  that do not match the real product, a first load of 30 MB of variants (load the default,
  fetch the rest on demand).

## 7. Immersive stage or world

No document. The window is a stage; the wheel, the pointer and the keyboard drive it.

- **Structure:** scenes instead of sections, an interface layer of very little HTML, often
  sound. The address bar may change per scene.
- **The 3D is for:** everything.
- **Signature moments:** the transition from one scene to the next; a world that reacts to
  how fast you scroll; something the visitor can pick up.
- **Effort:** 40 % scenes, 25 % transitions, 20 % interaction, 15 % loading and performance.
- **Build notes:** the wheel adds to a target value, the scene eases to it (no native
  scroll, so build keyboard and touch input too); scenes render to targets and a
  full-screen pass mixes them (`transitions`); every asset preloaded behind a real loader
  with a count; quality steps down by measured frame time (`performance`). Provide a way
  through for keyboard users and a plain page for no-WebGL.
- **Breaks on:** input that feels different on a trackpad and a mouse (normalise the
  wheel delta), no way back, 15 seconds of loader, a fan that spins up at once.

## 8. Data, globe or map

Numbers with a place or a shape: a network, routes, a market, a planet.

- **Structure:** the visual in the window, a legend, a few filters, copy that names the
  finding. Sometimes one section of a longer page.
- **The 3D is for:** showing a pattern that a table hides.
- **Build notes:** points and lines as instances or one `Points` object, never an object
  per datum; arcs as tubes or lines with a dash that moves along them; labels in HTML
  positioned from projected points, hidden when behind the globe; pick with a GPU id pass
  or a spatial index, not a raycast over 100,000 meshes. Colour by a scale that works for
  colour-blind readers, and say what it means.
- **Breaks on:** decoration that distorts the data, labels that overlap, a globe that spins
  by itself while someone tries to read it.

## 9. Campaign, event or fashion microsite

A moment: a drop, a show, a film. Short-lived, bold, shared on phones.

- **Structure:** one to four screens. Huge type, video, a date, one action.
- **The 3D is for:** attitude. A logo in chrome, type as geometry, a garment turning.
- **Build notes:** video carries more than WebGL here: a muted, looping, `playsinline`
  clip as the hero, with a shader over it or type cut out of it. Build for the phone
  first: most visitors arrive from a link in a feed. Keep it under 3 MB before the first
  frame.
- **Breaks on:** autoplay that does not start on a phone, type cut off at 390 wide, an
  idea that needs a desktop.

## 10. Personal site

One person: a name, what they do, proof, a way to reach them.

- **Structure:** one or two screens, or a short page. The name is the headline.
- **The 3D is for:** one memorable thing that says who they are: a desk, a face in points,
  a toy that can be played with.
- **Build notes:** small and fast beats large and impressive: one scene under 1 MB, one
  interaction, type that is chosen with care. The work links must be reachable in the
  first screen.
- **Breaks on:** a room full of clickable objects that hide the links, a loader on a site
  whose whole content is a name.

## When the answer is less 3D

Count the screens that need a scene. On kinds 4, 5 and 9 it is often one. A page with one
strong scene and nine well-set screens of type beats ten screens of scene. Where a picture,
a video or CSS does the job, use it: the 3D that remains gets the whole budget, and the
page is faster on the phones that most visitors hold.
