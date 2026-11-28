# The Depthview extension: what the developer sees

Read this before telling the developer where to click, and when a tool result looks wrong for
no reason in the scene. `get_inspector_state` reports the current state of everything below.
Use the names here exactly: they are the labels on screen.

## What shows by default

The side panel opens on **Inspect** alone: Camera views (the view of each section and the flow
between them), the scene tree, properties, changes and the AI agent pairing. **More tools**,
at the right end of the tab bar, shows the Realism, Perf, Resources, Animate and Learn tabs;
**Less** hides them again. When you use a realism tool the Realism tab opens by itself so the
developer can watch. Tell the developer to press **More tools** before naming one of those
tabs.

## Opening and closing

- Click the Depthview icon in Chrome's toolbar to open the inspector on the current tab. Click
  it again, press `Esc`, or use **Exit** to close.
- A page that was open before the extension was installed or reloaded must be reloaded first:
  the three.js hook has to be on the page before the site's own code runs. `get_status` then
  shows `sceneAvailable: false`, and `get_inspector_state` says the hook is missing.
- On exit every live change is put back, unless **Keep changes on the page after exit** is
  ticked. Either way nothing is in the source until it is written there.
- Sites on the WebGPU renderer, other engines, or with no three.js show the page as flat
  layers only: there is no scene to read.

## The window

| Part         | What is in it                                                                       |
| ------------ | ----------------------------------------------------------------------------------- |
| Top          | The mode switch (layer view / scene view), **Live preview**, **Exit**               |
| Left toolbar | The pointer tools (below)                                                           |
| Centre       | The view: the page as layers, or the 3D scene                                       |
| Side panel   | Tabs: **Inspect**, **Realism**, **Perf**, **Resources**, **Animate**, **Learn**     |
| Bottom bar   | The scroll timeline, **Record scroll**, the **View** switches, view angles and zoom |

### Left toolbar

| Tool                   | Does                                                            |
| ---------------------- | --------------------------------------------------------------- |
| Rotate view            | Drag to orbit                                                   |
| Pan                    | Right-drag, or `Space` + drag                                   |
| Zoom                   | Wheel, or drag up and down                                      |
| Select an object       | Click an object in the view                                     |
| Fly                    | Hold `W` `A` `S` `D`, `Q` / `E`, drag to look (scene view only) |
| Select the site camera | Selects the camera the site renders with                        |
| Select the next light  | Steps through the scene's lights                                |

### Bottom bar

- **Scroll** slider (also `Shift` + wheel over the view): scrolls the real site. A wheel-driven
  site (no native page scroll) moves stop by stop.
- **Record scroll**: scrolls the page top to bottom and draws the camera path with a marker per
  section. Needed before **Edit camera path**.
- **View** switches:

  | Switch            | On means                                                                                                     | Matters to your tools                                                                                                                                           |
  | ----------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | **Site pipeline** | The site draws through its own passes, post-processing included. Off: a raw draw, and the site stops drawing | Off: `get_performance` counts no draw calls, `audit_visuals` cannot read a real frame, effects are not seen through the site's passes. **Ask for it to be on.** |
  | **Follow camera** | The inspector's camera keeps its offset from the site camera as it travels                                   | No                                                                                                                                                              |
  | **Helpers**       | Outlines and icons for cameras and lights                                                                    | Shows in `take_screenshot view:"scene"`, not in `view:"site"`                                                                                                   |
  | **HTML plane**    | The page's HTML drawn as a plane in front of the site camera, with a distance slider                         | Same                                                                                                                                                            |
  | **Grid**          | A ground grid                                                                                                | Same                                                                                                                                                            |
  | **Wireframe**     | Every mesh as wireframe                                                                                      | Scene screenshots show wireframes                                                                                                                               |
  | **Site hover**    | Pointer moves over the view are passed to the site, so its hover effects play                                | No                                                                                                                                                              |

- View angles: front (`F`), side (`S`), back (`B`), zoom in and out, and back to the site's own
  view (`R`).

### Top

- **Live preview**: hides the inspector and shows the real page through the site's own camera,
  HTML included. `Esc` comes back. This is what `take_screenshot view:"site"` captures.

## Side panel tabs

### Inspect

- **Camera path**: appears after **Record scroll**. **Edit camera path** turns the recording
  into a few points; click one in the view, drag its orange handle to move the camera or its
  cyan handle to change where it looks. Add a point at the current scroll, delete (`Delete`),
  undo. **Preview on site** puts the site camera on the edited path; **Site camera view** looks
  through it. Then save as `camera-path.json`, or copy as code.
- **Scene tree**: every object. Click to select. From a row an object can be shown alone
  (isolate): everything else is hidden until it is turned off, in screenshots too. A
  **Scenes** picker appears when the site draws several scenes; Auto shows the one on screen.
- **Properties** of the selection: **Transform** (Position, Rotation°, Scale), **Material**
  (Colour, Roughness, Metalness, Opacity, Emissive, shader uniforms), **Light** (Colour,
  Intensity, Distance, Decay, Angle°, Penumbra), **Camera** (FOV, Near, Far, Zoom). Drag a
  field's letter to scrub, or type. The material's shader and its graph can be opened from
  here; a texture slot can try an image of the developer's own.
- Gizmo: `W` move, `E` rotate, `Q` off.
- Changes: **Undo** (`Ctrl/Cmd+Z`), **Reset changes**, **Copy as R3F** (JSX, plain three.js
  or JSON, with original and new values), **Copy for AI** (a message listing each change with
  file and line: works without the MCP server), **Apply to code** (writes through the local
  server), **Keep changes on the page after exit**.
- **Connect AI agent** (top bar, right; reads **Agent connected** when paired): opens a card
  where the developer types the code from `get_status` (the port is under "Port 7411: change").
  The first pairing is remembered: later sessions reconnect by themselves, and **Disconnect**
  forgets it. The card also shows the edits sent to the server and their status.

What the developer changes here by hand reaches you through `get_changes`, and their selection
through `get_object` with no arguments.

### Realism

The look, by hand: the same object `get_realism` and `set_look` work on.

- The **check**: a score out of 100, each issue with a one-click fix.
- **Colour & sharpness**: tone mapping, Exposure, Full resolution, Sharp textures, Smooth 1×
  screens.
- **World lighting**: studio presets made of light boxes; drag a light on the top-down pad;
  Turn rotates them all; Reflections strength; Show behind the scene.
- **Shadows**, **Surface** (presets, Roughness, Metallic, Clear coat, Glass, and fine
  **Detail** drawn as a normal map), **Edges** (Bevel this object, Amount).
- **Lens & effects**: Smooth edges, Ambient occlusion, Bloom, Depth of field, Vignette, Film
  grain. Locked until the project has the dev bridge (`depthviewVite()`).
- **Performance**: frames per second with the look and without, what each part costs,
  **Lighten**, **Step down on slow devices**.
- **Models**: each model with size, triangles, textures; **Adapt**, **Set down**, **Scale**.
- **Match a reference**: drop in a picture of the look wanted.
- **Your site's controls**: values the site declares with `depthviewControls`.
- **Save to project** writes `depthview-look.json`.

The developer may change the look while you work: call `get_realism` again before building on
an earlier result.

### Perf

Frames per second, Frame time, Long frames, Draw calls, Triangles, Render passes, JS memory,
and the render calls of one frame. The same numbers as `get_performance`.

### Resources

Textures, Geometries and Materials with memory and how many objects use each; selecting a row
selects an object that uses it. The same as `get_resources`.

### Animate

Hold and step the site's clock (the same as `set_time`), and camera keyframes; edits can be
saved to and loaded from a JSON file.

### Learn

**How it's made**: what the site is **Built with**, its techniques with **How to build it**
and what to **Look up**, **Motion** and **Renderer**. For learning how a site works; it does
not export the site's models, textures or code. **Ask AI how this is made** opens the built-in
assistant.

## The built-in assistant

A chat panel inside the inspector, separate from you. It answers with the developer's own
Anthropic API key, or a limited number of free questions. It is the only part of the extension
that sends anything to the network, and only when asked a question. You do not control it and
do not see its conversation.

## Layer view

Every site, 3D or not. The page is captured as layers (background, 3D scene, HTML, fixed UI)
that can be rotated and pulled apart (**Separate layers**, `L`). **Whole page (every scroll
stop)** captures up to 8 screens; **Recapture** after the page changes. Hover the HTML layer to
highlight elements, click one for its styles. `M` switches between layer view and scene view.

## Keyboard

| Key                        | Action                                |
| -------------------------- | ------------------------------------- |
| `Esc`                      | Exit (closes an open dialog first)    |
| `M`                        | Layer view / scene view               |
| `F` / `S` / `B`            | Front / side / back                   |
| `R`                        | Reset to the site's own view          |
| `L`                        | Separate layers                       |
| `W` / `E` / `Q`            | Gizmo: move / rotate / off            |
| `Delete`                   | Remove the selected camera-path point |
| `Ctrl/Cmd+Z`               | Undo                                  |
| `Space` + drag, right-drag | Pan                                   |
| `Shift` + wheel            | Scroll the site                       |

## What you can and cannot do to the inspector

- You can: select an object for the developer (`select_object`, which also switches to the
  scene view), scroll (`set_scroll`), hold the clock (`set_time`), change the look, add
  effects, record and edit the camera path. They see each of these happen.
- You cannot: flip the **View** switches, change tabs, isolate an object, open the assistant,
  or tick **Keep changes on the page after exit**. Ask the developer, with the name of the
  switch and where it is.
- With `open_preview` there is no inspector at all: none of this applies, and the page runs as
  a visitor gets it.

## When a result looks wrong: check these first

| Result                                                      | Likely switch                                                                  |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `get_performance` shows 0 draw calls                        | **Site pipeline** is off                                                       |
| `audit_visuals` reports a blank frame on a scene that shows | **Site pipeline** off, or the tab is not in front                              |
| A screenshot shows one object on its own                    | An object is isolated in the scene tree                                        |
| A screenshot is all lines                                   | **Wireframe** is on                                                            |
| `set_value` on the camera does nothing                      | A camera-path preview is driving the camera                                    |
| `take_screenshot` fails or is black                         | The tab is not in front, or the window is minimised                            |
| Object ids no longer work                                   | The page reloaded (a source edit hot-reloaded the scene): `find_objects` again |
