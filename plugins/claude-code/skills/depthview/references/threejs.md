# three.js, as it is now (checked against r187)

What changed in three.js while most tutorials stood still, and the set-up that is right today.
Taken from the three.js manual and the API documentation of r187. **For anything not here, or
on another version, ask `three_docs`**: it reads the documentation out of the three.js package
the project has installed, so the answer is for that version. A name it cannot find does not
exist in this version: do not write it.

## Names that are gone or going (do not write these)

| Old                                                                    | Now                                                                                                 | Since |
| ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ----- |
| `THREE.Clock`                                                          | `THREE.Timer`: `timer.update(now)` once per frame, then `getDelta()` / `getElapsed()`               | r183  |
| `PCFSoftShadowMap`                                                     | `PCFShadowMap` (the default; soft through `light.shadow.radius`). The old name warns and falls back | r186  |
| `RGBELoader`                                                           | `HDRLoader` (`three/addons/loaders/HDRLoader.js`)                                                   | r180  |
| `iridescenceThicknessRange`                                            | `iridescenceThicknessMinimum`, `iridescenceThicknessMaximum`                                        | r187  |
| `renderer.outputEncoding`, `sRGBEncoding`                              | `renderer.outputColorSpace = SRGBColorSpace` (the default), `texture.colorSpace`                    | r152  |
| `physicallyCorrectLights`, `useLegacyLights`                           | Nothing: light units are always physical                                                            | r155+ |
| `encodings_fragment` (shader chunk)                                    | `colorspace_fragment`                                                                               | r154  |
| `BufferGeometryUtils.mergeBufferGeometries`                            | `mergeGeometries`                                                                                   | r151  |
| `PostProcessing` (WebGPU)                                              | `RenderPipeline`                                                                                    | r18x  |
| `examples/jsm/...` in an import                                        | `three/addons/...`                                                                                  |       |
| A `<script>` tag for three.min.js, `THREE.OrbitControls` on the global | ES modules: `import * as THREE from 'three'`, add-ons from `three/addons/`                          |       |
| WebGL 1                                                                | Not supported                                                                                       | r163  |

## The renderer, set up right

```js
import * as THREE from 'three';

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true, // false when an EffectComposer draws the scene: give its target `samples`
  powerPreference: 'high-performance',
});
renderer.toneMapping = THREE.AgXToneMapping; // default is NoToneMapping: highlights clip
renderer.toneMappingExposure = 1;
renderer.shadowMap.enabled = true; // type defaults to PCFShadowMap
// outputColorSpace is SRGBColorSpace already. ColorManagement is on already.

renderer.setAnimationLoop(frame); // not requestAnimationFrame: the docs advise this one
```

Constructor defaults worth knowing: `antialias: false`, `alpha: false`,
`premultipliedAlpha: true`, `stencil: false`, `depth: true`, `preserveDrawingBuffer: false`,
`powerPreference: 'default'`, `logarithmicDepthBuffer: false`, `reversedDepthBuffer: false`
(needs `EXT_clip_control`; the logarithmic buffer is ignored when it is on),
`outputBufferType: UnsignedByteType` (`HalfFloatType` for HDR output).

Tone mapping constants: `NoToneMapping` (default), `LinearToneMapping`, `ReinhardToneMapping`,
`CineonToneMapping`, `ACESFilmicToneMapping`, `AgXToneMapping`, `NeutralToneMapping`,
`CustomToneMapping`. ACES bends hues (an orange turns red): for a product whose colour matters
use `NeutralToneMapping`; for a natural film roll-off `AgXToneMapping`.

Shadow map types: `BasicShadowMap`, `PCFShadowMap` (default), `VSMShadowMap` (every receiver
also casts).

### Size and pixel ratio

The manual's pattern: CSS decides the size of the canvas, the code makes the drawing buffer
match it, and only when it changed.

```js
function resize() {
  const dpr = Math.min(window.devicePixelRatio, 2); // above 2 the eye gains nothing
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false); // false: leave the CSS size to the stylesheet
  composer?.setPixelRatio(dpr);
  composer?.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
```

- The manual prefers multiplying the size yourself (`setSize(w * dpr, h * dpr, false)`) over
  `setPixelRatio`, because then `canvas.width` is exactly what you asked for (it matters for
  `gl_FragCoord`, reading pixels, 2D copies). Either way: **every render target and every
  composer must be sized in the same pixels as the canvas.**
- Fractional OS scaling makes `devicePixelRatio` lie upwards. Cap the pixel count too:
  if `w * h * dpr²` is over about 3840 × 2160, scale both sides by
  `Math.sqrt(max / count)`.
- A canvas is `display: inline` by default and leaves a gap under it: `display: block`.
- The visible height at a distance is `2 * Math.tan(fov / 2) * distance` (fov in radians).
  To keep objects the same size when the window height changes, change `fov`, not the position.

## Colour (the manual's rules)

- Working space is Linear-sRGB; output is sRGB. `ColorManagement.enabled` is `true` by default.
- Hex and CSS colours given to `Color` are converted from sRGB for you
  (`new Color('#808080').r` is `0.214`). Setting `.r .g .b` directly is linear, never converted.
- Colour textures (`map`, `emissiveMap`, `sheenColorMap`, `specularColorMap`): PNG and JPEG
  need `texture.colorSpace = THREE.SRGBColorSpace`. `GLTFLoader` sets it; `TextureLoader` does
  not.
- Everything else (`normalMap`, `roughnessMap`, `metalnessMap`, `aoMap`, `bumpMap`,
  `alphaMap`, `displacementMap`): leave `NoColorSpace` (the default).
- HDR and EXR files are `LinearSRGBColorSpace` and may hold values above 1.
- A `ShaderMaterial` does its own output conversion: end `main()` with
  `#include <tonemapping_fragment>` and `#include <colorspace_fragment>`.
- With post-processing the conversion needs `OutputPass`, once, at the end.
- A whole scene too dark: the conversion to sRGB is missing. Too pale: it happened twice.
  More light does not fix either.

## Lights (units and cost)

| Light              | Constructor defaults                                        | Notes                                                                                                                                                                                            |
| ------------------ | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `AmbientLight`     | `(0xffffff, 1)`                                             | No direction: it only lifts the darks. Not lighting                                                                                                                                              |
| `HemisphereLight`  | `(sky, ground, 1)`                                          | Sky colour from above, ground from below. A fill, with another light                                                                                                                             |
| `DirectionalLight` | `(0xffffff, 1)`                                             | Parallel rays from `position` towards `target`. Rotation does nothing. Add `light.target` to the scene when you move it                                                                          |
| `PointLight`       | `(0xffffff, 1, distance 0, decay 2)`                        | Intensity in **candela**. Leave `decay` at 2. Tens to hundreds for a room-size scene, not 1                                                                                                      |
| `SpotLight`        | `(0xffffff, 1, distance 0, angle π/3, penumbra 0, decay 2)` | Candela. `angle` at most π/2. `penumbra` 0 is a hard disc, 1 fades from the centre                                                                                                               |
| `RectAreaLight`    | `(0xffffff, 1, width 10, height 10)`                        | Standard and Physical materials only, **no shadows**. Call `RectAreaLightUniformsLib.init()` (`three/addons/lights/RectAreaLightUniformsLib.js`) or it looks wrong. Aimed by rotation, no target |

Every light is paid for on every lit pixel. Three or four, plus an environment.

## Shadows (from the manual)

- A shadow map is the scene drawn again from the light: one extra pass per shadow light,
  **six for a point light**. One shadow-casting light is the usual budget.
- `DirectionalLight` shadow camera defaults: an orthographic box `-5..5` wide and high,
  `near 0.5`, `far 500`. `shadow.mapSize` defaults to 512 × 512 (powers of two; the limit is
  `renderer.capabilities.maxTextureSize`). The map is stretched over the box: **make the box
  as small as the casters allow**, then raise the map size, not the other way round.
  After changing the box: `light.shadow.camera.updateProjectionMatrix()`.
- `SpotLight`: the shadow camera's field of view follows `angle`; set only `near`, `far`,
  `mapSize`.
- `LightShadow`: `bias 0`, `normalBias 0`, `radius 1` (blur; not with `BasicShadowMap`),
  `blurSamples 8` (VSM), `intensity 1` (0 to 1: how dark the shadow is), `autoUpdate true`.
- See the box: `scene.add(new THREE.CameraHelper(light.shadow.camera))`.
- A **fake shadow** is often better and nearly free: a plane just above the ground with a soft
  dark texture, `transparent: true`, `depthWrite: false`, fading as the object lifts.
- Forgetting `renderer.shadowMap.enabled = true` is the classic lost afternoon.

## Materials

Cost, cheapest first: Basic, Lambert, Phong, Standard, Physical. Use the cheapest that gives
the look, and Physical only where one of its extras is wanted.

`MeshStandardMaterial` defaults: `roughness 1`, `metalness 0`, `envMapIntensity 1`,
`normalScale (1, 1)`, `aoMapIntensity 1`, `displacementScale 1`, `flatShading false`.
"For best results always specify an environment map."

`MeshPhysicalMaterial` adds (all off by default, each one costs when on):

| Property                                  | Default     | What it is                                                    |
| ----------------------------------------- | ----------- | ------------------------------------------------------------- |
| `clearcoat`, `clearcoatRoughness`         | 0, 0        | A lacquer layer: car paint, wet surfaces, carbon              |
| `transmission`                            | 0           | Real see-through with refraction. Keep `opacity` at 1 with it |
| `thickness`                               | 0           | 0 is a thin wall (no bending). Scene units                    |
| `ior`                                     | 1.5         | 1.0 to 2.333                                                  |
| `attenuationColor`, `attenuationDistance` | white, ∞    | Tint that deepens with thickness                              |
| `dispersion`                              | 0           | Rainbow split at edges. Transmissive objects only             |
| `sheen`, `sheenRoughness`, `sheenColor`   | 0, 1, black | Cloth                                                         |
| `iridescence`, `iridescenceIOR`           | 0, 1.3      | Soap film, oil                                                |
| `anisotropy`, `anisotropyRotation`        | 0, 0        | Brushed metal. **Needs tangents** (see below)                 |
| `specularIntensity`, `specularColor`      | 1, white    | Reflection strength of non-metals                             |
| `reflectivity`                            | 0.5         | No effect at `metalness: 1`                                   |

- `renderer.transmissionResolutionScale` (default 1): lower it when transmission is too slow.
- Transmissive objects are drawn after the opaque ones, reading a copy of what is behind
  them. **They do not see each other, nor transparent objects.** A liquid inside a glass
  bottle is therefore an opaque (or alpha-tested) body, not a second transmissive one.
- `anisotropy` without a `tangent` attribute derives tangents from the UVs; where the UVs
  collapse (the centre of a lathe or disc, a pole) the result is not a number, and bloom
  spreads that pixel into a white blob. `geometry.computeTangents()` or no anisotropy.
- `roughnessMap` and `metalnessMap` **multiply** `roughness` and `metalness`. With a map,
  set the property to 1, or the surface comes out shinier than the map says.
- `aoMap` reads the red channel and needs a second UV set.

What cannot change after a material was first drawn without `material.needsUpdate = true`
(a recompile, a hitch): adding or removing a texture, `flatShading`, `fog`, `vertexColors`,
`transparent`, `alphaTest`, `side`, the number of lights. Swap a texture for another freely.
To avoid the hitch keep a 1 × 1 white texture, a zero-intensity light, zero-density fog in
place from the start.

## Textures

- GPU memory is `width × height × 4 × 1.33` bytes whatever the file weighs: a 3024 × 3761
  JPEG of 157 kB takes 60 MB. Small in pixels, not only in bytes.
- `minFilter` default `LinearMipmapLinearFilter` is the smooth one; `NearestFilter` and
  `LinearFilter` skip the mipmaps and shimmer in the distance.
- `wrapS`, `wrapT` default to `ClampToEdgeWrapping`. `repeat` only shows with
  `RepeatWrapping`. Changing a wrap mode after first use needs `texture.needsUpdate = true`.
- `rotation` turns around `center` (default `0, 0`, the corner): set `center` to `0.5, 0.5`.
- A `CanvasTexture` is the way to make text, gradients, noise and labels in code. Set
  `needsUpdate = true` after drawing into its canvas again.
- Wait for several files with one `LoadingManager` (`onProgress(url, loaded, total)`,
  `onLoad`): that is the real progress number for a loading screen.

## Camera

- `near` and `far` share the depth buffer's precision, most of it close to `near`. `near` as
  far out and `far` as close in as the scene allows; a tiny `near` is what z-fighting is.
- `logarithmicDepthBuffer` fixes it at a cost in speed; a last resort.
- After `fov`, `aspect`, `near`, `far` or `zoom`: `camera.updateProjectionMatrix()`.
- `camera.setViewOffset(fullW, fullH, x, y, w, h)` slides the picture inside the frame
  without changing the perspective: the way to put the subject on one side of the screen.
  `clearViewOffset()` undoes it.

## Fog and backgrounds

- `Fog(color, near, far)` is linear and lets you choose where it starts; `FogExp2(color,
density)` is closer to air. **Fog only colours what is drawn**: set the background to the
  same colour or the fog ends in a visible edge.
- `material.fog = false` keeps one object clear (a sky, a backdrop).
- `scene.background`: a `Color`, a texture, a cube map, or an equirectangular picture
  (`texture.mapping = THREE.EquirectangularReflectionMapping`). `backgroundBlurriness` (0 to
  1), `backgroundIntensity`, `backgroundRotation`.
- `scene.environment` lights every physical material that has no `envMap` of its own.
  `environmentIntensity`, `environmentRotation` (radians).
- A background that post-processing must affect has to be drawn by three.js; a CSS
  background behind a canvas with `alpha: true` is not.

## Environment maps without a file

```js
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
pmrem.dispose(); // the texture it returned stays yours
```

`fromScene(scene, sigma = 0, near = 0.1, far = 100, { size = 256, position })`: any scene of
bright panels becomes a studio. `fromEquirectangular(texture)` for an HDR picture
(`HDRLoader`). The result belongs to the caller; `dispose()` it when replaced.

## Geometry (what is built in)

Solids: `BoxGeometry`, `SphereGeometry`, `CylinderGeometry`, `ConeGeometry`,
`CapsuleGeometry(radius 1, height 1, capSegments 4, radialSegments 8, heightSegments 1)`,
`TorusGeometry`, `TorusKnotGeometry(radius 1, tube 0.4, tubularSegments 64, radialSegments 8,
p 2, q 3)`, `IcosahedronGeometry(radius 1, detail 0)`, `OctahedronGeometry`,
`DodecahedronGeometry`, `TetrahedronGeometry`, `PolyhedronGeometry`.

Made from a drawing:

- `LatheGeometry(points, segments = 12, phiStart = 0, phiLength = 2π)`: a `Vector2` profile
  (x is the radius, greater than 0; y the height) turned round the y axis. Bottles, glasses,
  vases, knobs, columns, rings.
- `ExtrudeGeometry(shapes, { depth 1, steps 1, bevelEnabled true, bevelThickness 0.2,
bevelSize bevelThickness − 0.1, bevelOffset 0, bevelSegments 3, curveSegments 12,
extrudePath })`: a 2D outline given depth, with a real bevel. Extrudes along +z. No bevel
  along an `extrudePath`. It is the base of `TextGeometry`.
- `TubeGeometry(path, tubularSegments 64, radius 1, radialSegments 8, closed false)`: a
  circle carried along a curve. Cables, pipes, ribbons, handles.
- `ShapeGeometry`: a flat outline, triangulated.
- Add-ons: `RoundedBoxGeometry(width 1, height 1, depth 1, segments 2, radius 0.1)`,
  `TextGeometry` (needs a `FontLoader` typeface JSON; its own defaults are huge: `size 100`,
  `depth 50`), `ParametricGeometry`, `ConvexGeometry`, `DecalGeometry(mesh, position,
orientation, size)`, `TeapotGeometry`, `LoftGeometry`.

Lines only: `EdgesGeometry(geometry, thresholdAngle)`, `WireframeGeometry`.

Segments are the trade: a 24 × 10 sphere and a 50 × 50 one look the same once smooth-shaded;
a silhouette close to the camera needs 64 and up, a plane needs 1 unless it is deformed.

### Your own geometry

- A vertex is position **and** normal **and** uv together. Where any one differs (a hard
  edge, a texture seam) the position is there twice. That is why a cube has 24 vertices.
- `computeVertexNormals()` smooths over shared vertices only: at a seam (the closing edge of
  a cylinder or lathe) it leaves a visible line. Fix: `BufferGeometryUtils.mergeVertices`
  first (after `deleteAttribute('uv')` if the UVs are not needed), or write the normals.
- `BufferGeometryUtils` (`three/addons/utils/BufferGeometryUtils.js`):
  `mergeGeometries(geometries, useGroups = false)` (null when attributes do not match),
  `mergeVertices(geometry, tolerance = 1e-4)`, `toCreasedNormals(geometry, creaseAngle =
π/3)` (smooth below the angle, hard above: bevel-free hard edges that still shade well).
- Buffers cannot grow. Allocate for the largest case and use `setDrawRange`, or make a new
  geometry and `dispose()` the old one.
- After changing an attribute: `attribute.needsUpdate = true`, and
  `computeBoundingSphere()` / `computeBoundingBox()` or culling uses the old shape.
- An attribute that changes every frame: `attribute.setUsage(THREE.DynamicDrawUsage)`.

## Many objects

- Every `Mesh` is a draw call. Hundreds of the same shape: `InstancedMesh(geometry,
material, count)`, `setMatrixAt(i, matrix)`, `setColorAt(i, color)`, then
  `instanceMatrix.needsUpdate = true` (and `instanceColor.needsUpdate`), then
  `computeBoundingSphere()` or the whole set is culled as if it sat at the origin.
- Different shapes, one material: `BatchedMesh(maxInstanceCount, maxVertexCount,
maxIndexCount, material)`, `addGeometry()` returns an id, `addInstance(id)` another.
- Static and never moving apart: `mergeGeometries` into one mesh, colours as a `color`
  attribute with `vertexColors: true`.
- Moving between whole arrangements: morph targets (`geometry.morphAttributes.position`,
  `mesh.morphTargetInfluences`).
- Points on a surface (scatter, particles that form a shape): `MeshSurfaceSampler`
  (`three/addons/math/MeshSurfaceSampler.js`): `new MeshSurfaceSampler(mesh).build()`, then
  `sample(position, normal)`.

## Curves and motion maths

- `CatmullRomCurve3(points, closed = false, curveType = 'centripetal', tension = 0.5)`.
  `getPoint(t)` follows the curve's own parameter: points bunch up between close keys.
  `getPointAt(u)` is even along the length. A camera path keyed by scroll wants `getPoint`
  with `t` taken from the key spacing; a train on a track wants `getPointAt`.
- `MathUtils.damp(x, y, lambda, dt)`: the frame-rate independent ease towards a target.
  `lambda` 3 to 6 for a camera. Also `lerp`, `clamp`, `mapLinear`, `smoothstep(x, min, max)`,
  `smootherstep`, `degToRad`.
- `Timer`: `timer.connect(document)` stops time while the tab is hidden, so nothing jumps
  when the visitor comes back. `timer.update(timestamp)` once per frame.

## Transparency (the manual's summary: "perfect transparency is hard")

- Objects are sorted back to front, triangles are not. A see-through object drawn
  double-sided loses back faces at some angles: draw it twice, `BackSide` first then
  `FrontSide`.
- `depthWrite: false` for glows, shadows planes, particles: nothing behind them is cut.
- Cut-outs (leaves, lettering, grilles): `alphaTest: 0.5`, opaque, no sorting at all. With
  MSAA add `alphaToCoverage: true` for smooth edges.
- `renderOrder` forces an order when sorting by distance picks the wrong one.

## Post-processing (WebGLRenderer)

```js
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, target);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.15, 0.5, 1.1)); // strength, radius, threshold
composer.addPass(new OutputPass()); // tone mapping + sRGB, once, here
// passes that need sRGB input (FXAAPass, a grain or vignette ShaderPass) go after OutputPass
composer.render(dt);
```

- The composer swaps two targets; the last enabled pass draws to the screen. Without
  `OutputPass` the picture is linear and untone-mapped: dark and harsh.
- `SMAAPass` works on linear colour: before `OutputPass`. `FXAAPass` on sRGB: after.
- `UnrealBloomPass` needs tone mapping set on the renderer. Threshold at or above 1 so only
  light brighter than white glows.
- Passes that exist: `GTAOPass(scene, camera, width, height)` (ambient occlusion),
  `BokehPass` (depth of field: `focus`, `aperture 0.025`, `maxblur 1`), `SSRPass`,
  `TAARenderPass`, `SSAARenderPass`, `OutlinePass`, `FilmPass`, `LUTPass`, `HalftonePass`,
  `RenderPixelatedPass`, `AfterimagePass`, `RenderTransitionPass`, `GlitchPass`, `ShaderPass`
  (your own: `tDiffuse` is the picture so far).
- `composer.setSize` and `setPixelRatio` on every resize.

## WebGPU and TSL (what the manual says)

- `import * as THREE from 'three/webgpu'`, shader nodes from `'three/tsl'`.
  `new THREE.WebGPURenderer({ antialias: true })`, falls back to WebGL 2 by itself
  (`forceWebGL: true` to test that). It starts asynchronously: use `setAnimationLoop`, or
  `await renderer.init()` before the first use.
- **Not supported there:** `ShaderMaterial`, `RawShaderMaterial`, `onBeforeCompile`,
  `EffectComposer` and its passes. They become node materials, TSL and `RenderPipeline`
  (`pass(scene, camera)`, effect nodes from `three/addons/tsl/display/`, `renderOutput()` to
  place tone mapping yourself).
- The manual calls it experimental still, and `WebGLRenderer` "the recommended choice for
  pure WebGL 2 applications", maintained but without large new features. Depthview reads
  `WebGLRenderer` scenes. Choose WebGPU for compute (millions of particles, fluids) and say
  what it costs.

## Freeing memory

three.js cannot free GPU memory by itself. `dispose()` what is no longer shown: geometries,
materials, textures (a material does not dispose its textures), render targets, PMREM
results, composers and passes, controls. Removing a mesh from the scene frees nothing.
`renderer.info.memory` counts what is still held. Disposing something still in use is not an
error: it is rebuilt on the next frame, with a hitch.

## Loading models

glTF (`.glb`) through `GLTFLoader` is the format: `setDRACOLoader`, `setKTX2Loader` (call
`ktx2.detectSupport(renderer)` first), `setMeshoptDecoder`. When a model looks wrong: check
the console and pass an `onError`; open the file in another viewer; scale by 1000 either way
(units); add a light; look for failed texture requests. A scene from an artist often arrives
with scaled or rotated parent nodes: print the graph before animating anything in it.

## The page around the canvas (from the manual's tips)

- three.js as the background of a page: the canvas `position: fixed; inset: 0`, behind the
  content (`z-index`), and `pointer-events: none` if the content must take the clicks.
- A transparent canvas: `alpha: true`. The canvas expects premultiplied alpha by default.
- Many 3D views on one page: **one** canvas and renderer, one scene per view, drawn with
  `setScissor` / `setViewport` where each placeholder element is. Browsers allow about 8
  WebGL contexts and nothing is shared between them.
- HTML that follows a 3D point: `v.project(camera)`, then
  `x = (v.x * 0.5 + 0.5) * width`, `y = (v.y * -0.5 + 0.5) * height`, set with a `transform`;
  hide it when `v.z` is outside -1 to 1. Or `CSS2DRenderer`.
- Text in the scene: HTML over it (sharpest, selectable), a `CanvasTexture`, `TextGeometry`
  for solid letters, or `troika-three-text` for SDF text from any font file.
- Nothing animating? Draw on demand (on input, on load, on resize) instead of every frame.
