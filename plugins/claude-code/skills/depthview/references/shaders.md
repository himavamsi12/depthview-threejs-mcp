# Shaders in three.js

## Three ways in, cheapest first

| Way                                               | When                                                                                                                                        | Live with Depthview                      |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| **Patch a built-in material** (`onBeforeCompile`) | The object should keep PBR lighting, shadows, fog and the environment, plus one custom thing: displacement, a fresnel rim, a dissolve, wind | `patch_shader`                           |
| **`ShaderMaterial`**                              | Fully custom look that needs no scene lighting: effects, backgrounds, particles, baked-light materials                                      | `add_effect kind:"custom"`, `set_shader` |
| **`RawShaderMaterial`**                           | Same, with nothing declared for you (you write `#version 300 es`, precision, every uniform)                                                 | `set_shader`                             |

Also: `three-custom-shader-material` (CSM) wraps `onBeforeCompile` with named outputs
(`csm_Position`, `csm_DiffuseColor`...) and is the tidy way in R3F. drei `shaderMaterial()`
makes a ShaderMaterial class with uniform props.

## What three.js declares for a ShaderMaterial

Vertex: `position`, `normal`, `uv` (attributes), `modelMatrix`, `modelViewMatrix`,
`projectionMatrix`, `viewMatrix`, `normalMatrix`, `cameraPosition`. Fragment: `viewMatrix`,
`cameraPosition`. No `#version` line, no `precision` line: three adds them. Write
`gl_FragColor`, `varying`, `attribute`, `texture2D`: three converts them for WebGL 2.

Minimal correct pair:

```glsl
// vertex
varying vec2 vUv;
varying vec3 vWorldNormal;
varying vec3 vWorldPosition;
void main() {
  vUv = uv;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorldPosition = world.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal); // uniform scale only
  gl_Position = projectionMatrix * viewMatrix * world;
}
```

```glsl
// fragment
uniform vec3 uColor;
varying vec2 vUv;
varying vec3 vWorldNormal;
varying vec3 vWorldPosition;
void main() {
  vec3 n = normalize(vWorldNormal);
  vec3 v = normalize(cameraPosition - vWorldPosition);
  float fresnel = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  gl_FragColor = vec4(uColor + fresnel, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
```

The last two lines are not optional: without them the object skips tone mapping and the sRGB
conversion and never matches the rest of the scene.

## Patching a built-in material

The built-in shaders are made of `#include <chunk>` lines. Replace a chunk line with itself
plus your code. Useful anchors:

| Anchor                                                         | Stage    | You can change                                     |
| -------------------------------------------------------------- | -------- | -------------------------------------------------- |
| `#include <common>`                                            | both     | Declare uniforms, varyings and functions after it  |
| `#include <begin_vertex>`                                      | vertex   | `transformed` (object-space position)              |
| `#include <beginnormal_vertex>`                                | vertex   | `objectNormal` (fix normals after displacing)      |
| `#include <project_vertex>`                                    | vertex   | `mvPosition` is set here; `gl_Position` after it   |
| `#include <color_fragment>`                                    | fragment | `diffuseColor` (rgba base colour) after it         |
| `#include <roughnessmap_fragment>`                             | fragment | `roughnessFactor` after it                         |
| `#include <metalnessmap_fragment>`                             | fragment | `metalnessFactor` after it                         |
| `#include <normal_fragment_maps>`                              | fragment | `normal` after it                                  |
| `#include <emissivemap_fragment>`                              | fragment | `totalEmissiveRadiance` after it                   |
| `#include <opaque_fragment>` (r154+, `output_fragment` before) | fragment | `outgoingLight` before it; `gl_FragColor` after it |
| `#include <dithering_fragment>`                                | fragment | The very end: final colour tweaks                  |

```js
const uniforms = { uTime: { value: 0 }, uAmount: { value: 0.1 } };
material.onBeforeCompile = (shader) => {
  Object.assign(shader.uniforms, uniforms);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uAmount;')
    .replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n  transformed += normal * sin(position.y * 6.0 + uTime * 3.0) * uAmount;',
    );
};
material.customProgramCacheKey = () => 'wobble-1'; // or two patched materials share one program
```

Traps: the shadow pass uses a different material, so a displaced mesh casts its undisplaced
shadow: give the mesh a `customDepthMaterial` (and `customDistanceMaterial` for point lights)
with the same displacement. Displacing vertices does not update normals: recompute them (two
neighbour samples and a cross product) or the lighting stays flat. Chunk names change between
releases: read the real shader with `get_shader` first, and pin the three.js version.

## Building blocks

**Hash and noise.** No `sin`-hash on its own in production: it bands on some GPUs.

```glsl
float hash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float noise(vec3 x) { // value noise, trilinear
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x),
                 mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                 mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { // 4 octaves
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.02 + 13.1; a *= 0.5; }
  return s / 0.9375;
}
```

For nicer noise use simplex (`glsl-noise`, Ashima/Stefan Gustavson) or sample a **noise
texture**: one texture read is far cheaper than 4 octaves of arithmetic. In a ray march
always use a texture when you can.

**Fresnel rim**: `pow(1.0 - saturate(dot(n, v)), power)`. Power 2–5. Add it to emissive, or
use it to mix towards the environment colour.

**Dissolve**: `float n = fbm(vWorldPosition * scale); if (n < uProgress) discard;` then a
glowing edge: `emissive += edgeColor * smoothstep(uProgress + width, uProgress, n);`.
With `alphaToCoverage` the cut is anti-aliased.

**Reveal by height or distance**: compare `vWorldPosition.y` (or distance to a point) with a
uniform, add noise to the edge so it is not a ruler line.

**Triplanar mapping** (texture without UVs): sample three times along the world axes, blend
by `pow(abs(normal), vec3(4.0))` normalised.

**Scrolling and distortion**: offset UVs by time; distort by a second noise read
(`uv += (texture2D(uNoise, uv * 2.0 + t).rg - 0.5) * 0.05`). Water, heat haze, flags.

**Soft edges on a quad**: `smoothstep` on distance to the centre, never a hard `step`
(it aliases).

**Screen-space UV**: `gl_FragCoord.xy / uResolution` (uResolution = drawing-buffer size, not
CSS size).

**Dither against banding**, last line before output:
`color += (hash(vec3(gl_FragCoord.xy, uTime)) - 0.5) / 255.0;`

**SDF shapes**: `length(p) - r` (circle), `max(abs(p).x - w, abs(p).y - h)` (box); anti-alias
with `fwidth`: `smoothstep(-fwidth(d), fwidth(d), d)`. MSDF text (troika-three-text, or a
baked atlas like igloo's) uses the same idea.

**Matcap**: a lit sphere image looked up by view-space normal: full "lighting" for one texture
read. Good for stylised objects and for cheap phones.

**Baked light material**: `gl_FragColor = texture2D(uBaked, vUv)` plus a small live term
(fresnel, a moving highlight). The cheapest good-looking material there is.

## Uniforms

- Share one `{ value }` object between materials that need the same time or mouse.
- Update in the render loop: `uniforms.uTime.value = clock.elapsedTime`. In R3F:
  `useFrame((s) => { ref.current.uniforms.uTime.value = s.clock.elapsedTime })`. Never through
  React state.
- Types: number → `float`; `Vector2/3/4` → `vec`; `Color` → `vec3`; `Matrix4` → `mat4`;
  `Texture` → `sampler2D`; arrays of those → GLSL arrays.
- A uniform that is declared but unused is removed by the compiler: no error, no effect.

## Performance rules for fragment shaders

- Cost = pixels covered × work per pixel × overdraw. A full-screen effect at pixel ratio 2 on
  a 1440p screen runs 14 million times a frame.
- Texture reads are the unit of cost. Dependent reads (UV computed from another read) are
  slower. Loops multiply everything.
- Move work to the vertex shader when it varies smoothly (lighting direction, fog amount).
- `highp` is the default in three; `mediump` on mobile saves little and breaks noise. Leave it.
- `discard` and `alphaTest` disable early depth rejection on some GPUs: avoid them on large
  surfaces.
- Branches on uniforms are fine. Branches on per-pixel values run both sides on some GPUs.
- First use of a new shader compiles it and stalls a frame (tens to hundreds of ms on
  Windows/ANGLE). Compile ahead: `renderer.compileAsync(scene, camera)`.

## Debugging

- Black object: `get_errors` (compile log, with line numbers), then output intermediate
  values as colour (`gl_FragColor = vec4(n * 0.5 + 0.5, 1.0)`).
- Works in one browser only: an implicit int/float conversion, a non-constant loop bound, or
  `inverse()`/`transpose()` on WebGL 1.
- NaN shows as black or as flashing pixels that bloom spreads: `normalize(vec3(0))`,
  `pow(negative, x)`, `sqrt(negative)`, `x / 0.0`. Guard with `max(x, 1e-4)`.
- Edit live with `set_shader` / `set_effect`: the compiler's errors come back with line
  numbers and a failed shader is put back at once.

## TSL

On `WebGPURenderer`, materials are node graphs written in TSL (`three/tsl`):
`material.colorNode = mix(colorA, colorB, fresnel)`, `material.positionNode = positionLocal.add(...)`.
It replaces GLSL strings and `onBeforeCompile`, and compiles to WGSL or GLSL. Use it for new
WebGPU projects; do not mix it into a WebGLRenderer project.
