# Performance

Measure first: `get_performance` (frame time, draw calls, triangles, passes),
`get_resources` (GPU memory), `get_lighting` (shadow passes). Change one thing, measure again,
report both numbers. Frame rate is capped by the screen: compare `frameMs.average`, not fps.

## Budgets

|                       | Desktop                                | Phone                          |
| --------------------- | -------------------------------------- | ------------------------------ |
| Frame time            | under 12 ms (leaves headroom at 60 Hz) | under 25 ms                    |
| Draw calls            | under 150                              | under 80                       |
| Triangles on screen   | under 1.5 M                            | under 400 k                    |
| Texture memory        | under 400 MB                           | under 150 MB                   |
| Pixel ratio           | min(device, 2)                         | min(device, 2), 1.5 when heavy |
| Full-screen passes    | 4–6                                    | 2–3                            |
| Shadow-casting lights | 1–2                                    | 1 or baked                     |
| First screen download | under 5 MB                             | under 3 MB                     |

## Where the time goes, and the fix

**Too many draw calls** (each mesh × each material × each pass):

- Merge static meshes that share a material: `BufferGeometryUtils.mergeGeometries`, or in
  Blender before export. `gltf-transform join`.
- Repeated objects: `InstancedMesh` (one call for thousands). Different geometries, one
  material: `BatchedMesh` (r159+).
- Share materials: two materials with identical settings are two programs' worth of state
  changes. `gltf-transform dedup`. Texture atlases so objects can share one.
- Every shadow light redraws the casters; every extra pass (transmission, reflection probe)
  redraws the scene.

**Too many pixels** (fill rate: frame time grows with window size):

- Cap the pixel ratio at 2. A 3× phone at full ratio draws 2.25× the pixels of 2×.
- Overdraw: large transparent layers, particles near the camera, stacked full-screen quads.
- Expensive fragment shaders on large surfaces: transmission, clearcoat, many lights,
  ray marching. Render heavy effects at half resolution.
- Post-processing: merge effects (pmndrs/postprocessing does), drop passes on phones.

**Too many triangles / vertices**: decimate (`gltf-transform simplify`, Meshopt), LODs (drei
`<Detailed>`), normal maps instead of geometry. Skinned and morphed meshes pay per vertex on
the CPU side of the GPU.

**CPU / JavaScript**:

- Allocation in the render loop (`new Vector3()` per frame) causes garbage-collection
  stutter: hoist temporaries.
- `matrixWorld` updates for thousands of objects: `matrixAutoUpdate = false` on static ones.
- Raycasting against dense meshes every pointer move: `three-mesh-bvh`
  (`geometry.computeBoundsTree()`), throttle to once a frame, raycast against proxies.
- React re-rendering every frame: see r3f.

**Memory and loading**:

- Textures dominate. PNG/JPEG decode to RGBA: 2048² = 16 MB + mips = 22 MB of GPU memory each.
  **KTX2** (Basis ETC1S for colour, UASTC for normals) stays compressed on the GPU, 4–8×
  smaller: `gltf-transform uastc` / `etc1s`, loaded with `KTX2Loader`.
- Resize to what the screen needs: `gltf-transform resize --width 1024`. A 4096² texture on
  an object 300 px tall is waste (`audit_visuals` reports the opposite case).
- Geometry: Meshopt (`gltf-transform meshopt`) or Draco. Quantise attributes.
- Dispose what leaves the scene: `geometry.dispose()`, `material.dispose()`,
  `texture.dispose()`, `renderTarget.dispose()`. three does not do it for you.

A one-line optimiser for any glTF:

```bash
npx @gltf-transform/cli optimize in.glb out.glb --compress meshopt --texture-compress ktx2 --texture-size 2048
```

## Render only when needed

A scene that does not animate should not draw 60 times a second.

- three: draw on change (controls `change` event, scroll, resize), not in a permanent loop.
- R3F: `<Canvas frameloop="demand">` and `invalidate()` when something changes.
- Pause when off screen (IntersectionObserver) and when the tab is hidden.
- Shadows of a static scene: `renderer.shadowMap.autoUpdate = false`.

## Adaptive quality

Decide from measured frame time, not from the user agent.

1. Start at pixel ratio `min(devicePixelRatio, 2)`.
2. Average the frame time over ~60 frames. Over budget: step down, in this order: shadow map
   size, pixel ratio (to 1.5, then 1), depth of field, ambient occlusion, bloom, anti-aliasing
   pass, particle count, volume steps.
3. Under budget for a few seconds: step back up one level. Add hysteresis so it does not flap.

drei: `<PerformanceMonitor onDecline onIncline>` and `<AdaptiveDpr>`. Depthview's saved look
does these steps itself with `performance: { adaptive: true }`; `lighten_look` shows them live.
`detect-gpu` gives a starting tier before the first measurement.

## Loading without hitches

- First-use stalls are shader compiles and texture uploads. Before the reveal:
  `await renderer.compileAsync(scene, camera)` (uses `KHR_parallel_shader_compile`), then
  `renderer.initTexture(texture)` for the big ones, or one render behind the loader.
- Keep the number of shader **variants** low: every different combination of material
  features, light count, fog, shadow settings is another program to compile. A light toggled
  on later recompiles every lit material: add it at intensity 0 from the start.
- Load in stages: first-screen assets, then the rest while idle. `LoadingManager` (or drei
  `useProgress`) for a real progress number.
- Decode off the main thread: KTX2 and Draco loaders use workers; `ImageBitmapLoader` for
  images.
- Code-split three and the scene from the page shell so the HTML paints first.

## Finding the cost of one thing

`remove_object` it, `get_performance`, `reset_changes`. For a look feature:
`measure_look_cost`. For resolution: `set_viewport { pixelRatio }` and measure at 1 and 2: if
frame time doubles, the scene is fill-rate bound; if it barely moves, it is draw calls or CPU.
`passesOfOneFrame` in `get_performance` lists every `renderer.render()` of a frame with its
target size and cost: the pass that should not be there is usually visible at once.
