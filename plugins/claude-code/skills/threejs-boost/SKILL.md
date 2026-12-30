---
name: threejs-boost
description: Make an existing three.js, React Three Fiber or WebGL site lighter without changing how it looks - less GPU work, less heat and battery use, a smaller download. Measures the real cost of the page, applies fixes in order of gain, fakes what is expensive (baked light, impostors, a background drawn once, pre-rendered clips), and proves the picture stayed the same. Use when a 3D site is slow, heavy, stutters, heats the laptop, spins up the fan, drains the battery, scores badly in Lighthouse or loads slowly, or when the user asks to optimise, lighten, speed up or compress a 3D website or its models and textures.
---

# threejs-boost: the same picture for less work

Every fix here is one of three moves: **don't draw it, draw it smaller, or draw it once and
reuse it.** Work in this order and stop when the page is light enough.

1. Measure.
2. Draw less: pixels, frames, canvases out of view. Any site, no change to the scene.
3. Load less: models and textures.
4. Fake what is still expensive.
5. Prove it: the cost went down **and** the picture is the same.

Never claim a gain without two measurements. Never keep a fix that changes the look unless the
developer agreed to it.

## 1. Measure

```bash
node scripts/measure.mjs http://localhost:5173            # what the page costs now
node scripts/measure.mjs http://localhost:5173 --head     # in a real window: real GPU time
```

Needs Node 22 and Chrome, no packages. It counts the work that reaches the GPU:

| Field | What it tells you |
| ----- | ----------------- |
| `drawnFps` / `refreshFps` | Frames really drawn, and how often the screen refreshed. Not the same thing |
| `megapixelsAllPassesPerSecond` | The best single number for heat: every pixel of every pass |
| `passesPerFrame` | Shadows, reflections, glow and blur each add passes |
| `drawCallsPerFrame`, `trianglesPerFrame` | Load on the CPU and on the vertex stage |
| `gpuMsPerFrame` | GPU time. `null` where the browser hides it |
| `drawnFpsOffScreen` | Above 0: the page keeps drawing a canvas nobody can see |
| `movesWithTheClockStopped` | `true`: something moves a fixed step per frame, or random grain |

**60 fps does not mean light.** A page that needs 2 ms and one that needs 15 ms both show
60 fps, and the second one heats the laptop. In Depthview's `get_performance`, `fps` and
`frameMs` come from the screen refresh, so use them to find stutter and use this script to find
cost.

Find what the time goes into:

- Halve the pixel ratio (`--dpr 1` against `--dpr 2`). `gpuMsPerFrame` drops a lot: too many
  **pixels**, go to step 2 and to the pass and shader fakes in step 4. It barely moves: too many
  **triangles or draw calls**, go to instancing, merging and impostors.
- Large download: step 3.

## 2. Draw less

Try it on the running page first, with no edit to its source:

```bash
node scripts/measure.mjs http://localhost:5173 --compare --out boost-check
```

This loads the page as it is, loads it again with `scripts/boost.js` in front, and compares cost
and picture. What `boost.js` does:

- caps the pixel ratio (1.5),
- draws at 30 fps while nobody touches the page and at 60 for a second after any input,
- stops drawing a canvas that is scrolled out of view.

It skips only the drawing. The page's own loop still runs at full speed, so fixed-step
animations keep their speed and DOM animations stay smooth. One-time bakes are never skipped,
and when a GPU simulation reads its own last frame, its steps are always drawn.

**Keep the result** in one of two ways:

- **You can edit the source: do it in the code** (better). `references/draw-less.md` has the
  pixel ratio cap, sharp when still, fps limit, stop when out of view, and render on demand, for
  three.js and React Three Fiber.
- **You cannot, or want it today: ship `boost.js`.** Copy it into the public folder and load it
  before every other script:
  `<script src="/boost.js" data-dpr="1.5" data-fps="30" data-active-fps="60"></script>`

Where `boost.js` does not fit: WebGPU pages (only the pixel ratio cap works), a canvas drawn in a
worker, and render-on-demand scenes, which are light already and could miss their very last frame.

Depthview's `audit_visuals` reports a canvas below the screen's full resolution as a fault. After
an agreed cap of 1.5 that finding is expected: check the edges by eye, and say so.

## 3. Load less

`references/files.md`: compress geometry, pick the texture format, size textures to the screen,
show the page before the 3D. Textures first, they are usually most of the download and of the GPU
memory.

## 4. Fake it

`references/fakes.md` has each one with code and with when it breaks.

| Expensive | Fake | Works when |
| --------- | ---- | ---------- |
| Live lights and shadows | Bake them into a texture | Lights and objects stand still |
| A still background | Draw it once, reuse the picture | The camera rests |
| A camera on a fixed path | A pre-rendered clip or frames | The visitor only scrolls |
| Far trees, crowds, buildings | Flat pictures taken from several sides | They are far away |
| Hundreds of the same object | One instanced draw call | They share a shape |
| Noise worked out per pixel | Draw the noise into a texture at the start | The pattern does not change |
| Full-size glow, blur, reflections | The same at half or quarter size | Always: they are soft anyway |
| Real glass | Reflection texture and a fresnel edge | Nobody looks through it closely |

Pick by gain, not by order. Find the still objects with `audit_motion` and
`get_animated_values`, the cost of one object by removing it and measuring again, and the passes
with `get_performance` (`passesOfOneFrame`).

`references/radio-island.md` is a worked example: a whole scene built with these fakes, with
3.3 million triangles a frame and no model or image files.

## 5. Prove it

```bash
node scripts/measure.mjs http://localhost:5173 --before https://the-old-version --out boost-check
```

Report four things: pixels per second before and after, GPU time if there is any, download size,
and `look`. Then open both pictures in `boost-check/` and look at them.

- `sameLook: true`: at most 1 % of the picture changed, or no more than the page differs from
  itself between two loads.
- `sameLook: null`: the page moves without reading the clock, so the two pictures show different
  moments. Judge by eye.
- `sameLook: false`: undo the last fix, measure again, tell the developer which one it was.

Say how you measured. Headless Chrome often draws with the CPU: its numbers are good for
before against after, not as an absolute. Check a real phone before calling a site light.

## What not to do

- Do not lower quality for everyone because of one slow device. Decide from measured frame time.
- Do not add a library for one of these fixes.
- Do not bake what must move, or use impostors near the camera.
- Do not promise "no heat". Live 3D always uses the GPU. The aim is less.
