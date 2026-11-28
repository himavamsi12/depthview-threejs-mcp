# Troubleshooting: from the symptom to the fix

For when something in a three.js or React Three Fiber project does not work. Start with
`diagnose`: one call that checks the page, the scene, the errors, the frame, the lights, the
memory and the frame rate, and returns what is wrong in order of weight. Then use this guide
for the cause. Visual faults in a scene that does draw are in the `visual-qa` guide.

Change one thing, reload (`open_preview` again), look (`take_screenshot`), and say what you
saw. Never guess a fix into the source without having confirmed the cause on the live page.

## Nothing on screen

| Check, in this order                             | Cause                                                                                            | Fix                                                                                                                                              |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `get_errors` shows an uncaught error             | The script stopped before the first frame                                                        | Fix that error first: everything after it never ran                                                                                              |
| `diagnose` says no canvas, or a canvas of 0 × 0  | The canvas is not in the page, or its parent has no height                                       | `html, body { height: 100% }`, a sized parent, `display: block`; then `renderer.setSize(w, h, false)`                                            |
| `diagnose` says three.js was not found           | The bundle did not load (404, a wrong import map), or the page uses another engine               | Check the network errors in `get_errors`; `import * as THREE from 'three'` through the bundler                                                   |
| three.js found, no scene drawn                   | `renderer.render(scene, camera)` is never called, or the loop was never started                  | `renderer.setAnimationLoop(frame)`; in R3F the `<Canvas>` must be mounted and have a size                                                        |
| A scene is drawn, the picture is one flat colour | The camera looks at nothing: inside the object, behind it, or the object is outside near and far | `describe_scene` gives `focus` and the camera; `camera.position` outside the bounds, `lookAt` its centre, `near`/`far` around the scene's radius |
| Black objects on a lit background                | No light and no environment (Standard and Physical materials need one), or normals are missing   | `scene.environment` (the `threejs` guide), a light; `geometry.computeVertexNormals()`                                                            |
| Everything black with post-processing            | A pass outputs an invalid number and the next pass spreads it; or no `OutputPass`                | Remove passes one at a time; clamp inputs to `pow`, `sqrt`, `normalize`; `anisotropy` needs tangents                                             |
| Worked, then went blank after a while            | The WebGL context was lost: too much memory, too many contexts                                   | `get_resources`; dispose what is not shown; one renderer per page; handle `webglcontextlost`                                                     |
| Blank only in production                         | Asset paths differ after the build; a model or texture 404s                                      | Import assets through the bundler or put them in `public/`; check `get_errors` on the built site                                                 |

## A model does not show, or shows wrong

- **Invisible.** Scale: try × 1000 and × 0.001 (`adapt_model` measures it against the scene).
  It may be there and tiny, or huge with the camera inside it.
- **Black.** No light or environment; or the file has no normals; or its textures failed to
  load (network errors in `get_errors`).
- **Washed out or too dark.** Colour space: a colour texture loaded by hand needs
  `texture.colorSpace = THREE.SRGBColorSpace`. `audit_visuals` names the texture.
- **Parts missing from some angles.** Single-sided faces seen from behind: `side:
THREE.DoubleSide` to confirm, then fix the normals in the file.
- **Disappears when the camera turns.** The bounding sphere is stale (skinned, instanced or
  shader-displaced geometry): `computeBoundingSphere()` after the change, or
  `frustumCulled = false` on that object.
- **Draco, KTX2 or Meshopt errors.** The loader for that compression was not given to
  `GLTFLoader` (`setDRACOLoader`, `setKTX2Loader` after `detectSupport(renderer)`,
  `setMeshoptDecoder`), or the decoder files are not served.
- **Animations do not play.** No `AnimationMixer`, or `mixer.update(delta)` is not called
  each frame, or the clip was never given `.play()`.

## Textures

- **Black, or an error about cross-origin data.** The image host sends no CORS header. Host
  the file with the site.
- **Upside down.** `texture.flipY`: `true` for images by default, `false` for glTF textures.
  A texture meant for a glTF model and loaded by hand needs `flipY = false`.
- **Blurry at a slant.** `texture.anisotropy = renderer.capabilities.getMaxAnisotropy()`.
- **Shimmering in the distance.** No mipmaps (`minFilter` set to `LinearFilter` or
  `NearestFilter`) or a size that is not a power of two on an old device.
- **Does not repeat.** `wrapS` and `wrapT` are `ClampToEdgeWrapping` by default.
- **A changed canvas or video does not update.** `texture.needsUpdate = true`.

## Colour is wrong

The `threejs` guide has the rules. In short: dark and harsh means the sRGB conversion is
missing (a `ShaderMaterial` without `#include <colorspace_fragment>`, a composer without
`OutputPass`); pale means it happened twice (tone mapping on the renderer and in the
composer); one texture off means that texture's `colorSpace`.

## It is slow

1. `get_performance`: `drawCalls`, `triangles`, `renderPasses`, `canvas.pixelRatio`.
2. `measure_look_cost` if a look is on; `get_resources` for memory.

| Reading                              | Usual cause                                                                          | Fix                                                                             |
| ------------------------------------ | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| Draw calls in the hundreds           | One mesh per small thing                                                             | `InstancedMesh`, `mergeGeometries`, shared materials                            |
| Passes far above 1 with no post      | Shadow-casting lights (six passes for a point light)                                 | One shadow light; `shadowMap.autoUpdate = false` on a static scene              |
| Pixel ratio 3                        | `setPixelRatio(devicePixelRatio)` unclamped                                          | `Math.min(devicePixelRatio, 2)`                                                 |
| Fine alone, slow full-screen         | Fill rate: transmission, big transparent layers, many lights, heavy fragment shaders | Fewer lights, smaller render targets for effects, `transmissionResolutionScale` |
| A hitch when something first appears | Shader compile or texture upload on first use                                        | `renderer.compileAsync(scene, camera)` and one hidden frame behind a loader     |
| Slower and slower over minutes       | A leak: objects made every frame, nothing disposed                                   | `renderer.info.memory` rising; create once, reuse, `dispose()`                  |
| Slow only while scrolling            | Layout work per scroll event, or reading layout each frame                           | Read `scrollY` once per frame; `{ passive: true }`; transform, not top/left     |

Typical finished sites, measured with these tools: 15 to 50 draw calls, under 150,000
triangles, textures no larger than 2048 on a side, no real-time lights at all (the `award-sites`
guide has the table).

## Memory and crashes on phones

- GPU memory for a texture is `width × height × 4 × 1.33` bytes whatever the file weighs.
  `get_resources` lists the largest. 4096 textures are for one hero asset at most.
- KTX2 (Basis) textures stay compressed on the GPU: about an eighth of the memory.
- A phone tab is killed near 300 to 400 MB. Half-resolution effects, `pixelRatio` capped at
  2, one render target per effect and not three.
- Every `WebGLRenderTarget`, `PMREMGenerator` result and composer made and dropped without
  `dispose()` stays on the GPU.

## Resize and layout

- **Stretched picture.** `camera.aspect` was not updated, or not followed by
  `updateProjectionMatrix()`.
- **Blurry after a resize, or on a second monitor.** The drawing buffer was not resized, or
  the composer was not (`composer.setSize`, `composer.setPixelRatio`). `audit_visuals`
  measures both.
- **A gap under the canvas, or a scrollbar.** `canvas { display: block }`.
- **Jumps on a phone when the address bar hides.** Size from the canvas's `clientWidth` and
  `clientHeight`, or `100dvh`, not `100vh`.

## Scroll and motion

- **The camera jerks with a mouse wheel.** It is bound straight to `scrollY`. Bind a target
  to the scroll and `damp` towards it. `audit_camera_motion` shows the jumps.
- **Scroll and scene drift apart.** Two sources of truth: a smooth-scroll library and
  `window.scrollY`. Read the library's value in the frame loop.
- **Motion speed depends on the screen's refresh rate.** A fixed step per frame. Multiply by
  the frame's `delta` (a `Timer`), or use `damp(x, target, lambda, delta)`.
- **Animation jumps after a tab switch.** A huge `delta`. Clamp it (`Math.min(delta, 0.1)`);
  `timer.connect(document)`.

## Shaders

- **Compile error.** `get_errors` gives the log with line numbers; `get_shader` the source
  that ran. In a `ShaderMaterial` do not redeclare `position`, `uv`, `normal`,
  `modelViewMatrix`, `projectionMatrix`, `cameraPosition`: three.js declares them.
- **Compiles, shows nothing.** End the fragment shader with `gl_FragColor = vec4(1.0, 0.0,
0.0, 1.0);` on the live page (`set_shader`). Red: the fault is in the colour maths. Nothing:
  the vertex shader puts it off screen, or the object is culled (`frustumCulled = false`).
- **A uniform change does nothing.** The material was cloned (each clone has its own
  uniforms), or the value was replaced instead of set: `uniform.value.copy(v)`.
- **`onBeforeCompile` patch stopped working after an upgrade.** The chunk name changed
  between versions: `three_docs { name: "ShaderChunk", full: true }` or `get_shader` on the
  live material shows the names this version uses.

## Transparency

Sorting is by object, not by triangle. See-through objects that cut each other wrongly:
`depthWrite: false` for glows and particles; `alphaTest` for cut-outs; two meshes (back
faces, then front) for a glass shell; `renderOrder` when distance sorting picks wrongly.
Transmissive (`transmission`) objects do not see each other at all.

## React Three Fiber

- **Two canvases, or everything twice in development.** React Strict Mode mounts twice:
  create objects with `useMemo` or JSX, clean up in the effect's return.
- **Re-renders every frame, slow.** `setState` inside `useFrame`. Mutate refs there instead.
- **A new object every render.** `new THREE.Vector3()` or a new geometry in the component
  body or in JSX args: `useMemo`, or pass arrays (`position={[0, 1, 0]}`).
- **`Multiple instances of Three.js being imported`.** Two copies of three in the bundle:
  `instanceof` checks fail and materials go black. One version in `package.json`, `dedupe:
['three']` in the Vite config.
- **Hooks used outside `<Canvas>`.** `useThree` and `useFrame` only work in its children.

## WebGPU and TSL

A scene drawn by `WebGPURenderer` is read, measured and reviewed by these tools, and its
values can be changed; the realism look, the effects and the shader tools refuse on it (they
draw with WebGL code). `get_status` says `renderer: "webgpu"`.

- **Nothing draws.** The renderer starts asynchronously: use `setAnimationLoop`, or `await
renderer.init()` before the first `render()`.
- **`ShaderMaterial`, `onBeforeCompile` or `EffectComposer` do nothing or throw.** Not
  supported there: node materials and TSL, `RenderPipeline` for post-processing.
- **An add-on throws.** Many have a separate class for this renderer (`SkyMesh` for `Sky`,
  `WaterMesh` for `Water`, `LensflareMesh`): `three_docs { name }` says which.
- **Imports.** `import * as THREE from 'three/webgpu'` everywhere, never mixed with `'three'`
  in the same app; shader functions from `'three/tsl'`.
- **Different on some machines.** Without WebGPU it runs on its WebGL 2 backend. Test that
  path with `forceWebGL: true`.

## The build

- **Works in dev, breaks in the build.** A file referenced by a string path the bundler
  cannot see; a decoder path (Draco, Basis) not copied to the output.
- **Import not found.** Add-ons moved: `three/addons/...`, not `three/examples/jsm/...`.
  `three_docs { search }` finds where a class lives in the installed version.
- **Type errors after an upgrade.** `@types/three` must match the three version.
- **A name that no longer exists.** `three_docs { name }`: it reports what replaced it. The
  `threejs` guide lists the common ones.
