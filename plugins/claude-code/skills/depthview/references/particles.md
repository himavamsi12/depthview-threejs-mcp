# Particles

## Pick the technique by count and behaviour

| Technique                           | Count     | Motion                                                       | Notes                                                                                                                  |
| ----------------------------------- | --------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| `Points` + shader                   | 1k–500k   | Stateless: position is a function of time and a seed         | Cheapest. Point size is capped by the GPU (often 64–256 px) and points are clipped when their centre leaves the screen |
| Camera-facing quads in one geometry | 1k–100k   | Stateless                                                    | No size cap, can be stretched and rotated. What Depthview's `add_effect` builds                                        |
| `InstancedMesh`                     | 100–50k   | CPU per instance, or attribute-driven in the shader          | Real geometry per particle (shards, leaves, coins), lit and shadowed                                                   |
| GPGPU (FBO ping-pong)               | 16k–4M    | Stateful simulation on the GPU: velocity, forces, collisions | Positions live in a float texture; a fragment shader advances them                                                     |
| WebGPU compute (TSL)                | millions  | Stateful                                                     | The clean way when WebGPU is the target                                                                                |
| CPU arrays + `needsUpdate`          | under ~5k | Anything                                                     | Simple; uploads the buffer every frame                                                                                 |

**Stateless first.** Most "magic dust", snow, rain, stars, embers and bokeh need no
simulation: `position = start + velocity * time`, wrapped with `fract` inside a box, plus
noise. No memory, no CPU, resumes perfectly after a pause, and it is deterministic for
screenshots. Simulate only when particles must react (to the pointer, to a shape, to each
other).

## Live with Depthview

`add_effect kind:"particles"` with a preset (`dust`, `snow`, `embers`, `fireflies`, `rain`,
`stars`), then `set_effect` uniforms: `uSize` (scene units), `uSpeed`, `uDirection`,
`uTurbulence`, `uTwinkle`, `uStretch`, `uOpacity`, `uSoftness`, `uColor`, `uColor2`, and
`count`. The box they live in is the object's `scale`; move it with `position`.
`get_effect_code` writes the component. For anything the presets cannot do, write your own
vertex and fragment shader on `geometry: "sprites"` (attributes `position` = a random point
in the unit box, `dvCorner` = quad corner -1..1, `dvSeed` = four random numbers).

## The stateless sprite shader, explained

```glsl
attribute vec2 dvCorner;   // which corner of the quad
attribute vec4 dvSeed;     // four random numbers per particle
uniform float uTime, uSize, uSpeed;
uniform vec3 uDirection;
varying vec2 vUv;
varying float vFade;
void main() {
  vec3 p = position + uDirection * uSpeed * uTime * (0.5 + dvSeed.x); // drift, each its own pace
  p = fract(p + 0.5) - 0.5;                                           // wrap inside the unit box
  vec3 e = smoothstep(0.5, 0.4, abs(p));
  vFade = e.x * e.y * e.z;                                            // fade at the faces: no popping
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  mv.xy += dvCorner * uSize * 0.5;                                    // billboard: offset in view space
  gl_Position = projectionMatrix * mv;
  vUv = dvCorner;
}
```

With `Points` instead: `gl_PointSize = uSize * uPixelRatio * (uScale / -mv.z);` and
`gl_PointCoord` in the fragment shader. Multiply by the pixel ratio or the particles halve in
size on a 2× screen.

## Making particles look good

- **Soft, not hard.** `alpha = 1.0 - smoothstep(0.0, 1.0, length(vUv))`, or a small texture.
  A hard disc reads as confetti.
- **Vary everything by seed**: size (×0.25–1), speed, phase, brightness, colour between two
  tones. Uniform particles look like a grid.
- **Few and deliberate beats many.** 300 well-placed dust motes in the light beam beat 30,000
  filling the screen. Start low.
- **Additive blending** for light (sparks, dust in a beam, fireflies), with `depthWrite:
false`. It cannot darken: on a white page it disappears. Use normal blending for snow, ash,
  smoke.
- **Depth**: far particles smaller and dimmer comes free with perspective; add fog by
  fading with `-mv.z`. Blur the near ones (bigger, softer, lower alpha) for a bokeh look.
- **Soft particles** (no hard line where a sprite cuts through a floor): read the scene depth
  texture and fade by the difference:
  `alpha *= smoothstep(0.0, uSoftDistance, sceneDepthLinear - particleDepthLinear);`.
  Needs a depth pre-pass or the composer's depth texture; skip it for small particles.
- **Motion blur for fast ones**: stretch the quad along its screen-space velocity (`uStretch`)
  and lower alpha by the same factor. That is rain and sparks.
- **Size in world units**, so the effect survives a camera move; clamp a minimum of about one
  pixel so far particles do not flicker (fade them instead).
- **HDR + bloom**: colours above 1 (`uColor * 4.0`) with bloom threshold 1 make embers glow
  without making the whole scene hazy.

## Sorting and transparency

- Additive particles need no sorting. `depthWrite: false`, `depthTest: true`.
- Alpha-blended particles drawn unsorted look wrong where they overlap. Options: keep them
  low-alpha and soft (errors vanish); premultiplied alpha with a hash-dither
  (`alphaHash`/`alphaToCoverage`) and `depthWrite: true`; sort on the CPU for small counts.
- Draw particles after opaque objects (they are, when `transparent: true`). Use `renderOrder`
  between particle systems.
- `frustumCulled = false` on any system whose shader moves vertices: the bounding sphere does
  not know.

## GPGPU: the FBO simulation

For particles with state (igloo's shape-forming swarm, fluid-like flow, attraction to the
pointer).

1. Two float render targets (`HalfFloatType` or `FloatType`, `NearestFilter`, no mipmaps), size
   √N × √N. Each texel is one particle: rgb = position, a = life (a second pair for velocity
   if needed).
2. A full-screen fragment shader reads the previous state and writes the next:
   `pos += vel * dt`. Swap the targets each frame (ping-pong).
3. The draw geometry has one vertex per particle carrying its texel UV; the vertex shader
   reads its position from the state texture (`texture2D(uPositions, aRef)`).

three ships `GPUComputationRenderer` (`three/addons/misc/GPUComputationRenderer.js`) for
steps 1–2. In R3F: drei `useFBO` plus `createPortal` for the simulation scene.

Forces worth knowing:

- **Curl noise**: the curl of a noise field is divergence-free, so particles swirl like smoke
  and never bunch up or drain. `vel = curl(pos * frequency + time)`.
- **Attraction to a shape**: bake target positions into a texture (sample the mesh surface
  with `MeshSurfaceSampler`, or a signed distance field as a 3D texture) and
  `vel += (target - pos) * strength`. Morph between shapes by blending two target textures.
- **Pointer**: pass the pointer's world position; push with `normalize(d) / (1.0 + dot(d, d))`.
- **Respawn**: when life runs out, reset to the emitter with a hash of the texel UV and time.
- Use a fixed time step (clamp `dt` to 1/30) or the simulation explodes after a tab switch.
- iOS: float render targets need `EXT_color_buffer_half_float`; use `HalfFloatType`.

## Instanced meshes as particles

`InstancedMesh(geometry, material, count)`; write matrices with `setMatrixAt` and set
`instanceMatrix.needsUpdate`. Better: leave matrices fixed and animate in the vertex shader
with an `InstancedBufferAttribute` seed, through `patch_shader`-style `onBeforeCompile`. Keeps
PBR lighting, costs one draw call. `instanceColor` for per-instance tint. Set
`mesh.count` lower on slow devices.

## Trails and ribbons

A trail is a strip of quads following a path: keep the last N positions per trail (in a
texture for GPGPU), expand to width in the vertex shader perpendicular to the view. Libraries:
`three.meshline` / drei `<Trail>` for a few; a GPGPU history texture for thousands.

## Budget

Overdraw is the cost, not vertex count: big soft sprites stacked near the camera are the
expensive case. Measure with `get_performance` before and after; if the frame time rises with
window size, it is fill rate: fewer or smaller sprites, or draw them into a half-resolution
target and composite. Phones: half the count, cap pixel ratio at 2.
