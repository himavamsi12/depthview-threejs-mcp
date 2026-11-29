# Building a 3D site from nothing: the method

How to get from an empty folder to a page that reads as finished, with the tools in this
server. It is the order of work that was used to build the reference site in
`test-sites/noctua` (a perfume bottle, plain three.js, no model files), and every "do not"
in it is a mistake that was made and measured there.

The rule over all of it: **you cannot see your own code. Open the preview, look, fix, look
again.** A first draft always has faults that only show in the picture.

Read `site-types` before this when the page is not a product page: a portfolio, a software
landing page and a wheel-driven world are different builds, and that guide has each. When
the brief is "like this site", the `reference-build` guide runs the whole job and sends you
here for the scene. The `page-craft` guide has the page layer in full: type scale, smooth
scroll, copy reveals, the loader.

Read `creative-direction` first: it decides the idea and the signature moment this method
then builds. After step 10, the `quality-loop` guide is the full list of gates.

## 0. Before any code: decide four things

1. **The subject.** One object the page is about. Not "a 3D scene": a bottle, a watch, a
   crystal, a machine part, a planet. If the user has a glTF model, that is it. If not, you
   model it in code (the `modeling` guide), or `find_assets` for one.
2. **Three materials that differ.** Clear against solid, polished against rough, metal
   against stone. One material everywhere is what makes a scene look like a render test.
3. **The palette.** One background colour (dark or light, never mid grey), one warm or cool
   accent, the text colour. Write them as CSS variables and use the same values in the scene.
   **Lock it:** neutrals for everything structural (set, supports, type), the accent only on
   what the eye should go to (the subject's key part, the active item, a light). An accent
   that is everywhere points at nothing.
4. **The journey.** Three to five stops, one per page section, each showing something the
   last did not: the whole, a detail close up, the back or the light through it, the top, the
   whole again with the call to action. One line of copy per stop.

Say these four to the user in a few lines and go. Do not ask them to choose unless they have
said they care.

## The two rules under everything

**One source of truth for every number.** A value that both the scene and the page show
(a depth, a progress, a price, a station) is computed by **one function**, and both read it.
In the reference dive site the depth gauge and the camera each mapped the scroll to a
station on their own; with the section headed "3,800 m" on screen the gauge read 3,424 m, in
the wrong zone's colour. Write `stateAt(scroll)` once, returning everything (camera key,
depth, zone, palette), and let the scene, the readouts and the CSS all take it from there.
Put the station positions where the sections really are: a section is "reached" when it is in
the middle of the screen.

**The scene is a function of time and scroll, nothing else.** Every position comes from
`f(elapsed, scroll)`, never from adding a little each frame to what was there (`x += speed`).
Then any moment can be drawn again exactly: a screenshot is evidence, a before and an after
show the same instant, and a tab that slept does not come back with everything displaced.
Damping (`damp(current, target, lambda, dt)`) is the one accumulation that is fine, because
it converges on the same place. To hold a moment for a picture: `set_time { action: "pause" }`.

## 1. The files

```
index.html      canvas, a loading veil, the navigation, one <section> per stop
src/style.css   type, layout, reveal transitions, the phone layout
src/main.js     renderer, lights, post-processing, camera path, the frame loop, the reveal
src/studio.js   the environment: what shiny things reflect
src/<subject>.js  the subject, built from geometry
src/set.js      floor, plinth, backdrop, contact shadow
src/dust.js     atmosphere
src/finish.js   the last pass: vignette, grain
```

One module per thing, each returning `{ group, update(t) }`. Give every mesh, light and group
a `name`: the tools address objects by name, and so will you.

Use plain three.js with Vite unless the project is React already (then the `r3f` guide).
Check each import you are not sure of with `three_docs { name }` before writing it.

## 2. The page first, with the canvas behind it

```css
#scene {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  z-index: 0;
}
main {
  position: relative;
  z-index: 10;
}
.panel {
  min-height: 120vh;
  display: flex;
  align-items: center;
  padding: 0 var(--pad);
}
```

- The canvas is fixed behind the page; the page scrolls natively over it. No scroll
  library is needed for this, and native scroll is what every device does well.
- **Type carries half of the impression.** A display face for headlines (a high-contrast
  serif, or a tight grotesque), a quiet face for text. Headline `clamp(60px, 9vw, 148px)` on
  the hero, `clamp(40px, 5vw, 78px)` on sections, line height 0.9 to 1. Body 14 to 16 px at
  1.7. Labels 10 to 12 px, capitals, letter spacing 0.2em and up, in the accent colour.
  Never a system font next to a crafted scene.
- Each section's copy sits in a column of about 480 px on **one side**; the scene puts the
  subject on the other (step 6). Alternate sides between sections.
- Copy rises in when its section arrives (`IntersectionObserver`, a class, a 1 s transition
  with a small stagger). The scene never waits for it.
- The subject will pass under the navigation at some stop. Give the navigation a scrim
  (`linear-gradient(to bottom, <background at 0.8>, transparent)`), or it becomes unreadable
  there.
- A phone has one column: copy at the bottom of each section over a dark foot
  (a gradient), subject in the upper part (step 6).

## 3. Renderer and environment

Renderer: the `threejs` guide has the set-up. Tone mapping `NeutralToneMapping` when the
subject's colour matters (ACES turns an amber liquid red), `AgXToneMapping` otherwise.

**The environment is the lighting.** Glass and metal show nothing but it. Build a studio:
a dark room with a few bright panels, rendered once with `PMREMGenerator.fromScene`.

```js
const room = new THREE.Scene();
const panel = (color, power, w, h, pos) => {
  const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  mat.color.set(color).multiplyScalar(power); // brighter than white: it is a light
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.position.set(...pos);
  mesh.lookAt(0, 0, 0);
  room.add(mesh);
};
room.add(
  new THREE.Mesh(
    new THREE.SphereGeometry(30), // so nothing reflects pure black
    new THREE.MeshBasicMaterial({ color: '#0d0b0a', side: THREE.BackSide }),
  ),
);
panel('#fff4e4', 3.2, 9, 5, [0, 9, 1.5]); // large and soft, above: the broad highlight
panel('#ffffff', 5.5, 0.9, 9, [-7, 2.5, 3]); // a tall strip each side: the edge lines
panel('#ffe2bd', 4, 0.7, 9, [7.5, 2.5, 1]);
panel('#ff9a4d', 2.2, 6, 3, [2, 2.2, -9]); // warm, behind: the rim
panel('#cfd8ff', 0.5, 7, 4, [0, 1, 10]); // a faint cool fill in front
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(room, 0.03).texture;
```

- **Panel power 0.5 to 6.** At 10 and up every reflection is far above white and bloom turns
  the subject into a glare. This was the first fault of the reference build.
- A strip gives a long clean line on a curved or bevelled edge; a large panel a soft
  gradient across a face. Place them like a photographer places soft boxes, then look at the
  highlights and move them.
- Or tune a studio live with `set_look world` (light boxes you can move) and `save_look`.

Direct lights on top, two at most:

- **Key**: a `SpotLight` from above and to one side, `penumbra 1`, shadows on. It makes a
  **pool of light** on the floor that falls off into the dark: that falloff is what makes a
  set look lit. A directional light lights the floor evenly to the horizon.
- **Rim**: a warm `SpotLight` from behind and the other side, no shadow. It draws the
  outline against the dark background.
- Spot and point intensities are candela: 50 to 300 at 5 to 10 units, not 1.

## 4. The set: no edges, no horizon

A floor that ends in a line against the background is the mark of a tutorial scene.

- **Fog in exactly the background colour**, starting before the floor would end:
  `scene.background = BG; scene.fog = new THREE.Fog(BG, 11, 26)`. The floor is a disc several
  times larger than the fog's far distance, dark, rough (0.8 and up), receiving shadows.
- **A glow behind the subject**: a large plane far back with a radial gradient in a
  `ShaderMaterial` (`fog: false`), brightest behind the subject and **gone before it reaches
  the floor line** (multiply by a `smoothstep` on height). It gives clear glass something to
  show; without it the empty part of a glass object is a black hole. A glow that reaches the
  floor is a wall with an edge: a horizon again. Put the plane **further away than the fog's
  far distance from every camera position**, or the floor behind it is cut off in a line.
- **A plinth** or a surface under the subject, of a third material (stone, concrete, wood),
  turned on a lathe with a soft edge.
- **A contact shadow**: one plane just above the surface with a soft radial dark texture
  (`CanvasTexture` with a radial gradient, `transparent`, `depthWrite: false`). It grounds
  the subject more surely than any shadow map and costs one quad.
- Surface variation without files: a tiling value-noise `CanvasTexture` as `bumpMap`
  (strength 0.2 to 0.6). **Do not put it in `roughnessMap` with `roughness` under 1**: the
  map multiplies, the surface turns shiny in patches and catches coloured blotches from the
  environment. That was the third fault of the reference build.

## 5. The subject

The `modeling` guide. The points that decide whether it reads as real:

- Every edge has a bevel. A razor edge catches no light; a bevel of 2 to 5% of the size
  catches a line of it, and that line is most of what "premium" means.
- Silhouettes close to the camera need segments: 96 to 160 round a lathe.
- Detail is geometry or a map, never a flat colour: flutes cut into a cap, a label, a seam.
- Metals: `metalness 1`, `roughness 0.15 to 0.35`. Glass: `transmission 1`, `thickness`
  a third of its size, `roughness` 0.03 to 0.06, `ior 1.5`, a little `dispersion` (under 0.2).
- A liquid in glass is an **opaque** body inside it (transmissive objects do not see each
  other), nearly as large as the inside, darker towards its edges (absorption) with an
  `onBeforeCompile` patch on `#include <color_fragment>`.
- Lettering on glass: a plane with an `alphaMap` drawn on a canvas, `transparent: true`.
  As an opaque cut-out it would also appear refracted inside the glass, doubled.

## 6. Framing and the scroll

One lens for the whole page: `fov` 24 to 32 for a product (a long lens flatters), 35 to 45
for a place. Change the lens only on a phone (step 8).

Each stop is a key: where the camera is, what it looks at, and **where on screen the subject
sits**.

```js
const KEYS = [
  { at: 0.0, pos: [0.9, 1.75, 8.6], look: [0, 1.7, 0], shift: 0.42 }, // whole, subject right
  { at: 0.26, pos: [1.9, 3.15, 3.0], look: [0, 2.6, 0], shift: 0.4 }, // detail, close
  { at: 0.52, pos: [-3.1, 1.2, 5.6], look: [0, 1.9, 0], shift: -0.42 }, // other side, subject left
  { at: 0.78, pos: [3.6, 3.9, 6.4], look: [0, 1.9, 0], shift: 0.4 }, // from above
  { at: 1.0, pos: [0, 1.6, 10.4], look: [0, 0.55, 0], shift: 0 }, // whole, centred, high in frame
];
const posCurve = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k.pos)));
const lookCurve = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k.look)));
```

- Between two keys ease the progress (`MathUtils.smootherstep`) so every key is a soft stop
  and the move between is one push. Map scroll to the curve parameter per segment, then
  `posCurve.getPoint(t)`, `lookCurve.getPoint(t)`, `camera.lookAt(look)`.
- **Put the subject on a side with `camera.setViewOffset`, not by aiming the camera away
  from it.** Aiming away turns the subject and skews it; the view offset slides the whole
  picture: `camera.setViewOffset(w, h, -shift * 0.25 * w, 0, w, h)` with `w`, `h` the
  drawing-buffer size. Interpolate `shift` with the keys.
- **Scroll is a target, the scene follows**:
  `scroll = MathUtils.damp(scroll, target, 4.5, dt)`, and the same for the pointer
  (`lambda` 3, a few centimetres of camera travel, not degrees of swing).
- Something always moves a little: the subject turns slowly with the scroll and breathes a
  few degrees by itself, dust drifts, a light pulses. A frame where nothing moves looks
  frozen.
- `prefers-reduced-motion`: no damping, no idle motion; keep the fades.
- The subject must not be cut by the frame or sit under the navigation at a stop: move the
  look-at point up or down until it is whole.
- Check the move: `audit_camera_motion` (it should say cinematic, with no jump or whip).
  The developer can then drag each view in the extension (**Camera views**) and you read
  them back with `get_camera_views`.

## 7. The last pass, and atmosphere

Composer: `RenderPass` into a `HalfFloatType` target with `samples: 4`, bloom, `OutputPass`,
then one `ShaderPass` of your own for the finish (after `OutputPass`: it works on the final
colours).

- **Bloom**: strength 0.1 to 0.2, threshold 1.1. It should be missed when off, not seen when
  on.
- **Vignette** 0.25 to 0.35. **Grain** 0.015 to 0.03, less in the highlights. **Fringe**
  under 1.5 px at the corners and zero in the centre: `uv ± c * dot(c, c) * 0.004` with `c`
  the offset from the centre. A fringe of ten pixels was the second fault of the reference
  build.
- **Dust**: 100 to 200 soft points, additive, opacity 0.05 to 0.2, drifting slowly, larger
  and fainter near the lens. Four hundred bright ones is a star field.
- `gl_PointSize` is in drawing-buffer pixels: scale it by
  `bufferHeight / (2 * tan(fov / 2)) / -mvPosition.z` or the dust changes size with the
  screen.

## 8. The phone

`camera.aspect < 0.9`: widen the lens (`fov` 38 to 42) instead of pulling the camera back,
drop the sideways shift, and move the subject **up** with the vertical view offset
(`0.2 * h`) so the copy has the lower third. Then `review_site { phone: true }`: copy over
the subject shows up there first.

## 9. The reveal

```js
await renderer.compileAsync(scene, camera); // every shader, without blocking the page
composer.render(0); // one hidden frame: textures and shadow maps upload
await document.fonts.ready; // canvas labels and the page's type are there
renderer.setAnimationLoop(frame);
document.body.classList.add('ready'); // the veil fades over about 1.4 s
```

A full-screen veil in the background colour covers all of that. Never show a half-built
frame, and never fake a timer: show a number that follows real steps.

## 10. Review until it is clean

After **every** round of changes: `open_preview` (reload), `get_errors`, then
`review_site`. It returns a picture of every stop and the faults it measured: glare, flat
frame, horizon line, fringe, heavy grain, unreadable copy, a stock primitive as subject, no
copy, a default typeface, a scroll that changes nothing.

1. Fix every high and medium issue in the source. Reload. Review again.
2. When it is clean, look at each picture and answer its `lookFor` questions honestly. Name
   the weakest stop and improve it. Two or three rounds are normal.
3. `review_site { phone: true }`.
4. `audit_visuals { scroll: [0, 25, 50, 75, 100] }`, `audit_camera_motion`,
   `get_performance`. Draw calls for a product page: under 60.
5. `audit_motion`: something alive at rest, nothing snapping, nothing animating out of view.
6. For taste, a second pair of eyes: the `second-opinion` prompt hands the pictures to a fresh
   agent that has not seen your code and so is not anchored on what you meant to build.
7. Show the user the pictures. Tell them what they can now set by hand in the extension:
   the view of each section (Camera views) and the flow between them.

`get_realism` scoring 95 means the render settings are in order. It does not mean the page
looks good: the old starter scene (a cube on a cylinder, a grey floor to a hard horizon)
scored 97. `review_site` and your own eyes decide.

## The faults of a first draft, in the order they were met

| Seen                                         | Cause                                                              | Fix                                                         |
| -------------------------------------------- | ------------------------------------------------------------------ | ----------------------------------------------------------- |
| A white glare over the subject               | Environment panels at 10× white and more, bloom on top             | Panel power 0.5 to 6; bloom 0.15, threshold 1.1             |
| A white blob that stays after that           | `anisotropy` on geometry without tangents: invalid pixels, bloomed | `computeTangents()` or no anisotropy                        |
| Red and yellow outlines towards the edges    | A fringe scaled wrong (tens of pixels)                             | Under 1.5 px at the corners                                 |
| The picture crawls with noise                | Grain at 0.045                                                     | 0.015 to 0.03                                               |
| Floor and stone covered in coloured blotches | `roughnessMap` multiplying a low `roughness`                       | `roughness` 0.8+, no roughness map; bump only               |
| Radial streaks on the top of a turned disc   | A lathe's UVs run round the axis                                   | Project UVs from above for that mesh                        |
| The label appears twice                      | An opaque label is refracted by the glass as well as drawn         | `transparent: true` so it is drawn after the glass          |
| The label is nearly black                    | Foil at `metalness 1` reflecting a dark room                       | `metalness` 0.3 to 0.5, a lighter colour                    |
| Clear glass reads as a black hole            | Nothing bright behind it                                           | A glow behind the subject                                   |
| The liquid is a red plastic block            | ACES tone mapping; a body much smaller than the glass              | Neutral tone mapping; fill the glass, darken its edges      |
| A line across the frame                      | The backdrop plane meeting the floor                               | Fade the glow out above the floor line; fog                 |
| The subject under the navigation, cut off    | The look-at point too low                                          | Raise it; a scrim under the navigation                      |
| Dust reads as stars                          | 400 bright points                                                  | 160, opacity 0.05 to 0.17                                   |
| On a phone the copy lies over the subject    | One column for both                                                | Subject up with the view offset; a dark foot under the copy |
