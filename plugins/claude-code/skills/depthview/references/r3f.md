# React Three Fiber

R3F is three.js with React managing the scene graph. Everything in the other guides applies;
this is what is specific to React.

## The one rule

**React renders the structure. The frame loop moves it.** Anything that changes every frame
(time, scroll, pointer, physics) is written to refs inside `useFrame`, never to state.

```tsx
function Spinner() {
  const ref = useRef<THREE.Mesh>(null!);
  useFrame((state, delta) => {
    ref.current.rotation.y += delta; // mutate
    ref.current.material.uniforms.uTime.value = state.clock.elapsedTime;
  });
  return <mesh ref={ref}>...</mesh>;
}
```

Wrong, in order of how often it is seen:

- `setState` inside `useFrame`, `onPointerMove` or a scroll handler: React re-renders the
  tree 60 times a second. Use a ref, or a store read with `getState()` (zustand) inside
  `useFrame`.
- Creating objects during render: `<mesh position={new THREE.Vector3(1, 2, 3)}>`,
  `args={[new THREE.BoxGeometry()]}`, an inline `uniforms={{ uTime: { value: 0 } }}`: a new
  object every render, so the material or geometry is rebuilt. `useMemo` them, or use arrays
  (`position={[1, 2, 3]}`).
- `new THREE.Vector3()` inside `useFrame`: allocate once outside the component.
- Mounting and unmounting to show and hide: it re-creates GPU resources and recompiles
  shaders. Toggle `visible`, or keep it mounted and animate opacity/scale.
- Conditional lights (`{on && <pointLight />}`): changing the light count recompiles every
  lit material. Keep the light, set `intensity={0}`.
- Reading `state.clock.elapsedTime` for motion that must be frame-rate independent: use
  `delta` and damp: `THREE.MathUtils.damp(current, target, lambda, delta)` or maath `easing.damp3`.

## Canvas set-up

```tsx
<Canvas
  dpr={[1, 2]}                       // pixel ratio between 1 and 2
  gl={{ antialias: true, powerPreference: 'high-performance' }}
  camera={{ fov: 35, near: 0.1, far: 100, position: [0, 1, 6] }}
  shadows                            // PCF by default; "variance" for VSM
  frameloop="always"                 // "demand" for scenes that only change on input
>
```

- R3F sets sRGB output and ACES tone mapping by default. `flat` turns tone mapping off,
  `linear` turns the sRGB output off (rarely what you want). When a postprocessing
  `<EffectComposer>` does tone mapping, turn the renderer's off:
  `gl={{ toneMapping: THREE.NoToneMapping }}` or the image is mapped twice.
- With an EffectComposer, `antialias: false` on the canvas and `multisampling={4}` on the
  composer.
- A narrow field of view (25–40°) looks like a product photograph; 50–75° looks like a game.
- Keep `near`/`far` tight around the scene (depth precision: z-fighting).
- The canvas fills its parent: give the parent a size. Resizing is handled; do not call
  `setSize` yourself.

## drei, the parts worth knowing

| Need                                       | drei                                                                                                      |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| Lighting from an HDRI or built from shapes | `<Environment>` with `<Lightformer>` children; `preset` only for prototypes (it downloads from a CDN)     |
| A product on a floor                       | `<ContactShadows>`, `<AccumulativeShadows>` + `<RandomizedLight>`, `<Stage>`, `<Center>`, `<Bounds>`      |
| Models                                     | `useGLTF` (+ `useGLTF.preload`), `gltfjsx` to turn a .glb into a component with named meshes              |
| Textures                                   | `useTexture`, `useKTX2`, `useVideoTexture`                                                                |
| Glass and special materials                | `<MeshTransmissionMaterial>`, `<MeshReflectorMaterial>`, `<MeshDistortMaterial>`, `<MeshWobbleMaterial>`  |
| Custom shader as a JSX element             | `shaderMaterial()` + `extend()`                                                                           |
| Scroll                                     | `<ScrollControls>` + `useScroll()` (its own scroll container), or Lenis/GSAP driving a ref                |
| Text                                       | `<Text>` (troika SDF, crisp at any size), `<Text3D>`                                                      |
| HTML pinned to 3D                          | `<Html transform occlude>`: real DOM, so use it sparingly                                                 |
| Clouds, sparkles, stars                    | `<Cloud>` / `<Clouds>` (sprite stacks), `<Sparkles>`, `<Stars>`, `<Trail>`                                |
| Instancing                                 | `<Instances>` / `<Instance>`, `<Merged>`                                                                  |
| Performance                                | `<PerformanceMonitor>`, `<AdaptiveDpr>`, `<AdaptiveEvents>`, `<Detailed>` (LOD), `<Bvh>`, `<Preload all>` |
| Off-screen rendering                       | `useFBO`, `<RenderTexture>`, `<MeshPortalMaterial>`                                                       |
| Camera                                     | `<PerspectiveCamera makeDefault>`, `<CameraControls>`, `<CameraShake>`                                    |

`<Float>` for idle motion. `<Preload all />` compiles and uploads everything up front.

## Loading and Suspense

- `useGLTF`, `useTexture` suspend. Wrap the scene in `<Suspense fallback={null}>` and show
  progress with `useProgress()` in the DOM (not inside the canvas).
- Preload at module level (`useGLTF.preload(url)`) so loading starts with the bundle.
- A `<Suspense>` boundary per section lets the first screen appear before the rest loads.
- Loaded assets are cached by URL: the same model used twice is one geometry. To place it
  twice, `scene.clone()` or `<Clone>`, or better `<Instances>`.

## Scroll-driven camera

```tsx
function Rig({ progress }: { progress: React.MutableRefObject<number> }) {
  const smooth = useRef(0);
  useFrame((state, delta) => {
    smooth.current = THREE.MathUtils.damp(smooth.current, progress.current, 4, delta);
    curve.getPointAt(smooth.current, state.camera.position);
    lookCurve.getPointAt(smooth.current, target);
    state.camera.lookAt(target);
  });
  return null;
}
```

The scroll handler only writes `progress.current`. Depthview's `useCameraPath(path)` from
`depthview-r3f-bridge/camera-path` is this, driven by a `camera-path.json` you can edit in
the inspector (`edit_camera_path`, `save_camera_path`).

GSAP: animate plain objects or refs (`gsap.to(ref.current.position, {...})`), with
ScrollTrigger `scrub: 1` for smoothing. Never tween React state.

## Post-processing

```tsx
<EffectComposer multisampling={4} enableNormalPass={false}>
  <N8AO aoRadius={0.5} intensity={1.5} />
  <Bloom mipmapBlur luminanceThreshold={1} intensity={0.4} />
  <ToneMapping mode={ToneMappingMode.AGX} />
  <Vignette offset={0.3} darkness={0.5} />
  <Noise opacity={0.04} premultiply />
</EffectComposer>
```

`@react-three/postprocessing`. Effects are merged into as few passes as possible. Emissive
materials that should glow: `emissiveIntensity > 1` and `toneMapped={false}`.

## Events and interaction

- Pointer events raycast the whole scene on every move. `<Bvh>` around heavy models, or
  `raycast={() => null}` on meshes that never need events, or `<AdaptiveEvents>`.
- `e.stopPropagation()` so the nearest hit wins.
- Hover state changes the cursor and maybe a colour: that one `setState` is fine. Per-frame
  follow-the-pointer motion is not: read `state.pointer` in `useFrame`.

## Cleanup

R3F disposes geometries, materials and textures of unmounted JSX elements. It does **not**
dispose what you create by hand (`new THREE.WebGLRenderTarget`, textures made in effects):
dispose in the effect's cleanup. `dispose={null}` on shared assets you want to keep.

## With Depthview

- Add `depthviewVite()` and `<DepthviewBridge />` (see the skill): objects then know their
  file and line, and `apply_changes_to_code` writes literal props exactly.
- Name the meshes (`name="Coin"`): looks, surfaces and effects find objects by name.
- `get_effect_code` returns an effect as an R3F component ready to render inside `<Canvas>`.
- `patch_shader` returns `onBeforeCompile` source: put it on the material element
  (`<meshStandardMaterial onBeforeCompile={...} customProgramCacheKey={() => 'key'} />`),
  with the callback memoised.
